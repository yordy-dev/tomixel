import {CAMERA_WINDOW_SIZES,cameraBubbleAtHeight,type BubblePosition,type CameraSize} from '../../shared/camera-size';
import { app, BrowserWindow, screen } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Settings } from '../../shared/types';
import {cameraBounds,cameraNormalized,cameraPreference,fitWindow,loadWindowPositions,panelBounds,panelPreference,panelView,placementDisplay,windowSizes,type Bounds,type PlacementDisplay,type WindowPositions} from '../../shared/window-positions';

export const devURL = !process.env.LOCAL_RECORDER_PACKAGED_TEST && process.env.VITE_DEV_SERVER_URL === 'http://127.0.0.1:5173' ? process.env.VITE_DEV_SERVER_URL : undefined;
export const entry = path.join(__dirname, '../dist/index.html');
export function trusted(url: string) {
  try { const u = new URL(url); return devURL ? u.origin === devURL : u.protocol === 'file:' && u.pathname === new URL(pathToFileURL(entry).href).pathname; } catch { return false; }
}
export class Windows {
  main!: BrowserWindow;
  camera: BrowserWindow | null = null;
  teleprompter: BrowserWindow | null = null;
  private teleprompterRequested = false;
  private teleprompterReady = false;
  private teleprompterDrag: { cursor: Electron.Point; window: Electron.Point } | null = null;
  private teleprompterPointerTimer: NodeJS.Timeout | null = null;
  private teleprompterIgnoresMouse = false;
  private teleprompterRevealTimer: NodeJS.Timeout | null = null;
  private lastPage = 'home';
  private bubbleBounds: Electron.Rectangle | null = null;
  private bubbleFullscreen = false;
  private forceBubbleFullscreen = false;
  private resizingBubble = false;
  private bubblePosition:BubblePosition = { x: 0, y: 1 };
  private positionsSaveTimer: NodeJS.Timeout | null = null;
  private watchingDisplays = false;
  private bubblePreferences: Settings | null = null;
  private mainHiddenByUser = false;
  private controllerPinned = false;
  private revealTimer: NodeJS.Timeout | null = null;
  private readonly positionsFile = path.join(app.getPath('userData'), 'window-positions.json');
  private positions: WindowPositions = this.loadPositions();
  private loadPositions() {
    try { return loadWindowPositions(JSON.parse(fs.readFileSync(this.positionsFile, 'utf8'))); }
    catch { return loadWindowPositions(undefined); }
  }
  private savePositions() {
    if (this.positionsSaveTimer) { clearTimeout(this.positionsSaveTimer); this.positionsSaveTimer = null; }
    try {
      fs.mkdirSync(path.dirname(this.positionsFile), { recursive: true });
      const temporary = `${this.positionsFile}.tmp`;
      fs.writeFileSync(temporary, JSON.stringify(this.positions), 'utf8');
      fs.renameSync(temporary, this.positionsFile);
    } catch { /* A preference write must not interrupt recording. */ }
  }
  private queuePositions() {
    if (this.positionsSaveTimer) clearTimeout(this.positionsSaveTimer);
    this.positionsSaveTimer = setTimeout(() => this.savePositions(), 120);
  }
  private displayFor(pref: { displayId: number } | undefined) {
    return placementDisplay(pref, screen.getAllDisplays(), screen.getPrimaryDisplay());
  }
  private boundsFor(page: string) {
    const view = panelView(page)!;
    const pref = this.positions.views[view];
    return panelBounds(page, pref, this.displayFor(pref || this.positions.views.home));
  }
  private rememberMain(bounds: Bounds) {
    const view = panelView(this.lastPage); if (!view) return;
    this.positions.views[view] = panelPreference(this.lastPage, bounds, screen.getDisplayMatching(bounds));
    this.queuePositions();
  }
  /** Flush only deliberate moves; the current bounds may be a temporary clamp. */
  persistPosition() { this.savePositions(); }
  hideMain() { this.mainHiddenByUser = true; this.main.hide(); }
  revealMain() { this.mainHiddenByUser = false; this.main.show(); }
  private refreshDisplayPlacement = () => {
    if (!this.main || this.main.isDestroyed()) return;
    if (this.lastPage === 'countdown') this.main.setBounds(screen.getDisplayMatching(this.main.getBounds()).bounds);
    else if (windowSizes[this.lastPage]) this.main.setBounds(this.boundsFor(this.lastPage));
    if (this.camera && this.bubblePreferences) this.updateBubble(this.bubblePreferences);
  };
  private refreshProtection(win: BrowserWindow) { win.setContentProtection(false); setTimeout(() => { if (!win.isDestroyed()) win.setContentProtection(true); }, 80); }
  private blockCloseShortcut(win: BrowserWindow) {
    win.webContents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && input.control && !input.alt && !input.meta && input.key.toLowerCase() === 'w') event.preventDefault();
    });
  }
  private pinOverlay(win: BrowserWindow) {
    if (win.isDestroyed()) return;
    win.setAlwaysOnTop(true, 'screen-saver');
    if (win.isVisible()) win.moveTop();
  }
  private reinforceOverlay(win: BrowserWindow) {
    setTimeout(() => this.pinOverlay(win), 40);
  }
  private create(width: number, height: number, bubble = false) {
    const win = new BrowserWindow({ width, height, show: false, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: !bubble, resizable: false, maximizable: false,
      title: bubble ? 'Tomixel Camera' : 'Tomixel', autoHideMenuBar: true, icon: path.join(__dirname, '../dist/icon.png'),
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false }
    });
    this.blockCloseShortcut(win);
    win.setContentProtection(true);
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e, url) => { if (!trusted(url)) e.preventDefault(); });
    if (devURL) void win.loadURL(`${devURL}${bubble ? '/#bubble' : ''}`);
    else void win.loadFile(entry, bubble ? { hash: 'bubble' } : {});
    return win;
  }
  open() {
    const bounds = this.boundsFor('home');
    this.main = this.create(bounds.width, bounds.height);
    this.main.setBounds(bounds); this.lastPage = 'home';
    this.savePositions();
    this.main.on('will-move', (_event, next) => this.rememberMain(next));
    this.main.on('blur', () => { if (this.controllerPinned) this.reinforceOverlay(this.main); });
    this.main.on('show', () => { if (this.controllerPinned) this.reinforceOverlay(this.main); });
    this.main.once('ready-to-show', () => this.main.show());
    if (!this.watchingDisplays) {
      this.watchingDisplays = true;
      screen.on('display-removed', this.refreshDisplayPlacement);
      screen.on('display-added', this.refreshDisplayPlacement);
      screen.on('display-metrics-changed', this.refreshDisplayPlacement);
    }
    return this.main;
  }
  showTeleprompter(s: Settings) {
    if (this.teleprompter && !this.teleprompter.isDestroyed()) {
      if (this.teleprompterRequested) { this.hideTeleprompter(); return; }
      this.teleprompterRequested = true;
      if (this.teleprompterReady) this.revealTeleprompter(s);
      return;
    }
    this.teleprompterRequested = true; this.teleprompterReady = false; this.teleprompterIgnoresMouse = false;
    const area = screen.getDisplayMatching(this.main.getBounds()).workArea;
    this.teleprompter = new BrowserWindow({ width: s.teleprompterWidth, height: 330, x: area.x + Math.round((area.width - s.teleprompterWidth) / 2), y: area.y + 24, show: false, frame: false, transparent: true, backgroundColor: '#00000000', resizable: true, minWidth: 360, minHeight: 180, alwaysOnTop: true, skipTaskbar: true, title: 'Tomixel Teleprompter', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false } });
    this.blockCloseShortcut(this.teleprompter);
    this.teleprompter.setContentProtection(true);
    const prompt = this.teleprompter;
    prompt.setHasShadow(false);
    prompt.on('blur', () => { if (this.teleprompterRequested) this.reinforceOverlay(prompt); });
    prompt.on('show', () => this.pinOverlay(prompt));
    prompt.on('move', () => { prompt.setContentProtection(true); this.pinOverlay(prompt); this.updateTeleprompterPointer(); });
    this.teleprompter.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    this.teleprompter.webContents.on('will-navigate', (event, url) => { if (!trusted(url)) event.preventDefault(); });
    if (devURL) void this.teleprompter.loadURL(`${devURL}/#teleprompter`); else void this.teleprompter.loadFile(entry, { hash: 'teleprompter' });
    this.teleprompter.once('ready-to-show', () => { this.teleprompterReady = true; this.revealTeleprompter(s); });
    this.teleprompter.on('closed', () => { this.stopTeleprompterPointer(); this.teleprompter = null; this.teleprompterRequested = false; this.teleprompterReady = false; this.teleprompterDrag = null; });
  }
  private revealTeleprompter(s: Settings) {
    const win = this.teleprompter;
    if (!win || win.isDestroyed() || !this.teleprompterRequested) return;
    // Reopening a layered HWND can leave its old surface in desktop capture.
    // Refresh exclusion while transparent, then reveal after composition settles.
    win.setOpacity(0); win.setContentProtection(false);
    win.setContentProtection(true);
    win.webContents.send('bubble-config', s); win.webContents.send('teleprompter-visibility', true);
    this.pinOverlay(win); win.showInactive();
    if (this.teleprompterRevealTimer) clearTimeout(this.teleprompterRevealTimer);
    this.teleprompterRevealTimer = setTimeout(() => {
      this.teleprompterRevealTimer = null;
      if (this.teleprompterRequested && this.teleprompter === win && !win.isDestroyed()) { win.setContentProtection(true); win.setOpacity(1); }
    }, 180);
    this.stopTeleprompterPointer(); this.updateTeleprompterPointer();
    this.teleprompterPointerTimer = setInterval(() => this.updateTeleprompterPointer(), 16);
  }
  private stopTeleprompterPointer() {
    if (this.teleprompterPointerTimer) clearInterval(this.teleprompterPointerTimer);
    this.teleprompterPointerTimer = null;
  }
  private updateTeleprompterPointer() {
    const win = this.teleprompter;
    if (!win || win.isDestroyed() || !win.isVisible()) return;
    const bounds = win.getBounds(), cursor = screen.getCursorScreenPoint();
    const x = cursor.x - bounds.x, y = cursor.y - bounds.y;
    // Header/footer match the existing 40px/52px CSS rows. Keep native resize
    // edges interactive while allowing clicks and wheel through the script.
    const inside = x >= 0 && y >= 0 && x < bounds.width && y < bounds.height;
    const chrome = inside && (y < 40 || y >= bounds.height - 52 || x < 6 || x >= bounds.width - 6);
    const ignore = !this.teleprompterDrag && !chrome;
    if (ignore === this.teleprompterIgnoresMouse) return;
    win.setIgnoreMouseEvents(ignore, { forward: true });
    win.setContentProtection(true); this.teleprompterIgnoresMouse = ignore;
  }
  hideTeleprompter() {
    this.stopTeleprompterPointer();
    if (this.teleprompterRevealTimer) clearTimeout(this.teleprompterRevealTimer);
    this.teleprompterRevealTimer = null;
    this.teleprompterRequested = false; this.teleprompterDrag = null;
    if (this.teleprompter && !this.teleprompter.isDestroyed()) { this.teleprompter.webContents.send('teleprompter-visibility', false); this.teleprompter.hide(); }
  }
  dragTeleprompter(action: 'start' | 'move' | 'end') {
    const win = this.teleprompter;
    if (!win || win.isDestroyed() || !win.isVisible()) return;
    const cursor = screen.getCursorScreenPoint();
    if (action === 'start') { const [x, y] = win.getPosition(); this.teleprompterDrag = { cursor, window: { x, y } }; this.updateTeleprompterPointer(); return; }
    const start = this.teleprompterDrag;
    if (start) win.setPosition(start.window.x + cursor.x - start.cursor.x, start.window.y + cursor.y - start.cursor.y);
    if (action === 'end') { this.teleprompterDrag = null; this.updateTeleprompterPointer(); }
  }
  prepareForCapture() { if (this.teleprompter && !this.teleprompter.isDestroyed() && this.teleprompter.isVisible()) this.teleprompter.setContentProtection(true); }
  stageLayout(page: string, s: Settings) {
    if (this.main.isDestroyed()) return;
    if (this.revealTimer) { clearInterval(this.revealTimer); this.revealTimer = null; }
    this.main.setOpacity(0);
    this.layout(page, s);
  }
  revealLayout() {
    if (this.main.isDestroyed()) return;
    if (!this.mainHiddenByUser) { this.main.showInactive(); if (this.controllerPinned) this.reinforceOverlay(this.main); }
    const started = Date.now();
    if (this.revealTimer) clearInterval(this.revealTimer);
    this.revealTimer = setInterval(() => {
      if (this.main.isDestroyed()) { if (this.revealTimer) clearInterval(this.revealTimer); this.revealTimer = null; return; }
      const progress = Math.min(1, (Date.now() - started) / 90);
      this.main.setOpacity(1 - Math.pow(1 - progress, 3));
      if (progress >= 1) { if (this.revealTimer) clearInterval(this.revealTimer); this.revealTimer = null; }
    }, 16);
  }
  fitHome(cssHeight: number) {
    if (this.lastPage !== 'home') return;
    const bounds = this.boundsFor('home');
    const area = screen.getDisplayMatching(bounds).workArea;
    const height = Math.min(area.height, Math.max(200, Math.ceil(cssHeight * this.main.webContents.getZoomFactor())));
    const next = fitWindow({ ...bounds, height }, area);
    const current = this.main.getBounds();
    if (current.height !== next.height || current.width !== next.width) this.main.setBounds(next);
  }
  layout(page: string, s: Settings) {
    if (this.lastPage === page) return;
    if (page !== 'countdown' && !windowSizes[page]) return;
    this.lastPage = page;
    this.main.setResizable(page==='preview');
    if (page === 'countdown') {
      this.controllerPinned = true;
      this.main.setBounds(screen.getDisplayMatching(this.main.getBounds()).bounds);
      this.pinOverlay(this.main);
      if (!this.mainHiddenByUser) { this.main.showInactive(); this.reinforceOverlay(this.main); }
      return;
    }
    this.main.setBounds(this.boundsFor(page));
    const controller = page.startsWith('controller');
    this.controllerPinned = controller && s.alwaysOnTop;
    if (this.controllerPinned) this.pinOverlay(this.main); else this.main.setAlwaysOnTop(false);
    if (controller && !s.showControls) this.main.hide();
    else if (!this.mainHiddenByUser) { if (controller) this.refreshProtection(this.main); this.main.showInactive(); if (this.controllerPinned) this.reinforceOverlay(this.main); }
  }
  bubbleSettings(s: Settings): Settings { return this.forceBubbleFullscreen ? { ...s, cameraView: 'fullscreen' } : s; }
  private bubblePlacement(bounds:Bounds,display:PlacementDisplay,size:CameraSize):BubblePosition {
    return {...cameraNormalized(bounds,display),cameraBubble:cameraBubbleAtHeight(size,screen.getDisplayMatching(bounds).bounds.height,bounds.width-2)};
  }
  getBubblePosition(s: Settings) {
    const display = this.displayFor(this.positions.camera),size = CAMERA_WINDOW_SIZES[s.size];
    return this.bubblePlacement(cameraBounds(this.positions.camera, size, display),display,s.size);
  }
  private rememberCamera(bounds: Bounds) {
    const display = screen.getDisplayMatching(bounds);
    this.positions.camera = cameraPreference(bounds, display);
    this.bubblePosition = this.bubblePlacement(bounds,display,this.bubblePreferences?.size||'small');
    this.queuePositions(); this.main.webContents.send('bubble-position', this.bubblePosition);
  }
  moveBubble(delta: { x: number; y: number }) {
    if (!this.camera || this.bubbleFullscreen) return;
    const current = this.camera.getBounds(), next = { ...current, x: Math.round(current.x + delta.x), y: Math.round(current.y + delta.y) };
    const bounds = fitWindow(next, screen.getDisplayMatching(next).workArea);
    this.camera.setBounds(bounds); this.rememberCamera(bounds);
  }
  showBubble(show: boolean, s: Settings, forceFullscreen = false) {
    if (!show) { this.camera?.destroy(); this.camera = null; this.bubbleFullscreen = false; this.forceBubbleFullscreen = false; this.bubbleBounds = null; this.bubblePreferences = null; return; }
    this.forceBubbleFullscreen = forceFullscreen;
    if (this.camera) { this.updateBubble(s); return; }
    this.bubblePreferences = s;
    const display = this.displayFor(this.positions.camera),size = CAMERA_WINDOW_SIZES[s.size];
    const bounds = cameraBounds(this.positions.camera, size, display);
    this.bubblePosition = this.bubblePlacement(bounds,display,this.bubblePreferences?.size||'small');
    this.camera = this.create(bounds.width, bounds.height, true);
    this.pinOverlay(this.camera); this.camera.setSkipTaskbar(true); this.camera.setBounds(bounds);
    this.updateBubble(s);
    this.camera.once('ready-to-show', () => { if (this.camera) { this.refreshProtection(this.camera); this.camera.showInactive(); this.reinforceOverlay(this.camera); } });
    this.camera.on('blur', () => { if (this.camera) this.reinforceOverlay(this.camera); });
    this.camera.on('show', () => { if (this.camera) this.reinforceOverlay(this.camera); });
    this.camera.on('will-move', (_event, bounds) => { if (!this.bubbleFullscreen && !this.resizingBubble) this.rememberCamera(bounds); });
  }
  updateBubble(s: Settings) {
    if (!this.camera) return;
    this.bubblePreferences = s;
    this.pinOverlay(this.camera); s = this.bubbleSettings(s); this.resizingBubble = true;
    try {
      const current = this.camera.getBounds();
      if (s.cameraView === 'fullscreen') {
        if (!this.bubbleFullscreen) this.bubbleBounds = current;
        this.bubbleFullscreen = true;
        const display = screen.getDisplayMatching(this.bubbleBounds || current).bounds,scale = s.fullscreenScale / 100;
        const width = Math.max(1, Math.round(display.width * scale)),height = Math.max(1, Math.round(display.height * scale));
        this.camera.setBounds({ x: display.x + Math.round((display.width-width)/2), y: display.y + Math.round((display.height-height)/2), width, height });
      } else {
        this.bubbleFullscreen = false;
        const display = this.displayFor(this.positions.camera),size = CAMERA_WINDOW_SIZES[s.size];
        const bounds = cameraBounds(this.positions.camera, size, display);
        this.camera.setBounds(bounds); this.bubbleBounds = null;
        this.bubblePosition = this.bubblePlacement(bounds,display,this.bubblePreferences?.size||'small');
        this.main.webContents.send('bubble-position', this.bubblePosition);
      }
      this.reinforceOverlay(this.camera);
      if (this.lastPage.startsWith('controller') && this.controllerPinned) this.reinforceOverlay(this.main);
    } finally { this.resizingBubble = false; }
  }
}
