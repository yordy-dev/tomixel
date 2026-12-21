import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const output = path.resolve(`test-results/capture-controls-layout-${Date.now()}`);
const profile = path.join(output, 'profile');
await fs.mkdir(profile, { recursive: true });
await fs.writeFile(path.join(profile, 'settings.json'), JSON.stringify({ schemaVersion: 12, settings: { cameraEnabled: false, micEnabled: false } }));
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' };
delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
try {
  const page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  const devices = ['videoinput', 'audioinput'].flatMap(kind => Array.from({ length: 14 }, (_, index) => ({
    kind, deviceId: `${kind}-${index}`, label: `Dispositivo ${index + 1} · ${index === 1 ? 'USB'.repeat(45) : 'Nombre largo de la entrada para probar el ajuste'}`,
  })));
  await page.addInitScript(devices => {
    navigator.mediaDevices.enumerateDevices = async () => devices;
    navigator.mediaDevices.getDisplayMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const context = canvas.getContext('2d');
      let frame = 0;
      const paint = () => { context.fillStyle = ++frame % 2 ? '#21566a' : '#305d6c'; context.fillRect(0, 0, canvas.width, canvas.height); };
      paint();
      const timer = setInterval(paint, 50), stream = canvas.captureStream(20);
      const track = stream.getVideoTracks()[0], stop = track.stop.bind(track);
      track.stop = () => { clearInterval(timer); stop(); };
      return stream;
    };
  }, devices);
  await page.reload();
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  assert.equal(await page.getByText('Solo en tu equipo', { exact: true }).count(), 0);
  await app.evaluate(({ BrowserWindow, Tray, nativeImage }) => {
    globalThis.captureNotices = [];
    Tray.prototype.displayBalloon = function (options) {
      globalThis.captureNotices.push({ ...options, hasLogo: !nativeImage.createFromPath(options.icon).isEmpty() });
    };
    BrowserWindow.getAllWindows().find(window => window.getTitle() === 'Tomixel').webContents.send('command', 'camera-small');
  });
  await expectNativeNotice(app, 'Cámara pequeña.');
  const notification = await app.evaluate(() => globalThis.captureNotices.find(notice => notice.content === 'Cámara pequeña.'));
  assert.equal(notification.title, 'Tomixel');
  assert.equal(notification.iconType, 'custom');
  assert.equal(notification.hasLogo, true);
  assert.equal(await page.getByText('Cámara pequeña.', { exact: true }).count(), 0);
  async function zoom(factor) {
    await app.evaluate(({ BrowserWindow }, factor) => BrowserWindow.getAllWindows().find(window => window.getTitle() === 'Tomixel').webContents.setZoomFactor(factor), factor);
    await page.waitForFunction(factor => Math.abs(devicePixelRatio / window.initialCaptureScale - factor) < .05, factor);
  }
  await page.evaluate(() => { window.initialCaptureScale = devicePixelRatio; });
  await zoom(1.5);
  const overflowingLabels = await page.locator('.panel-footer button').evaluateAll(buttons => buttons.filter(button => button.scrollWidth > button.clientWidth + 1).map(button => button.textContent));
  assert.deepEqual(overflowingLabels, [], 'Los botones de Inicio deben contener sus etiquetas al ampliar el texto');
  await zoom(1);
  await app.evaluate(({ ipcMain, nativeImage }) => {
    const thumbnail = nativeImage.createFromBitmap(Buffer.alloc(320 * 180 * 4, 255), { width: 320, height: 180 }).toDataURL();
    const portrait = nativeImage.createFromBitmap(Buffer.alloc(180 * 320 * 4, 255), { width: 180, height: 320 }).toDataURL();
    let requests = 0;
    ipcMain.removeHandler('sources');
    ipcMain.handle('sources', () => {
      if (++requests === 3) throw new Error('Test source refresh failure');
      if (requests === 4) return [];
      return [
        { id: 'screen:1:0', displayId: '1', name: 'Pantalla de prueba', thumbnail, width: 1920, height: 1080 },
        ...(requests === 2 ? [] : [{ id: 'screen:2:0', displayId: '2', name: 'Pantalla vertical', thumbnail: portrait, width: 1080, height: 1920 }]),
        ...Array.from({ length: 12 }, (_, index) => ({ id: `window:${index + 1}:0`, displayId: '', name: `Ventana de prueba ${index + 1}${index === 1 ? ' — ' + 'NombreExtenso'.repeat(15) : ''}`, thumbnail })),
      ];
    });
  });
  await page.locator('.source-card').click();
  const first = page.locator('.source-tile').first();
  await first.waitFor();
  const panels = await page.locator('.source-tile').evaluateAll(tiles => tiles.map(tile => tile.getBoundingClientRect().toJSON()));
  assert.equal(panels.length, 2);
  assert.ok(panels.every(panel => panel.width >= 290 && panel.width <= 360), 'Cada pantalla debe tener una vista previa amplia');
  assert.equal(panels[0].top, panels[1].top, 'Dos pantallas deben caber en la misma fila');
  const area = page.getByRole('button', { name: 'Seleccionar área', exact: true });
  await area.click();
  const stage = page.locator('.area-stage');
  const box = await stage.boundingBox();
  assert.ok(box.width >= 390 && box.width <= 580, JSON.stringify(box));
  assert.equal(await stage.evaluate(el => getComputedStyle(el).borderRadius), '0px');
  await stage.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('button', { name: 'Usar esta área' }).isEnabled(), true);
  const dimensions = await page.locator('#area-size').textContent();
  await page.keyboard.press('Shift+ArrowRight');
  assert.notEqual(await page.locator('#area-size').textContent(), dimensions);
  await page.mouse.move(box.x + box.width * .15, box.y + box.height * .2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .65, box.y + box.height * .6, { steps: 8 });
  await page.mouse.up();
  assert.equal(await page.getByRole('button', { name: 'Usar esta área' }).isEnabled(), true);
  assert.equal(await stage.locator('.area-selection').evaluate(el => getComputedStyle(el).borderRadius), '0px');
  const selection = stage.locator('.area-selection');
  for (const corner of ['nw', 'ne', 'sw', 'se']) {
    const before = await selection.boundingBox();
    const left = corner.endsWith('w'), top = corner.startsWith('n');
    const x = before.x + (left ? 0 : before.width), y = before.y + (top ? 0 : before.height);
    // Grab slightly inside the corner, not the exact border pixel.
    await page.mouse.move(x + (left ? 5 : -5), y + (top ? 5 : -5));
    await page.mouse.down();
    await page.mouse.move(x + (left ? -11 : 11), y + (top ? -11 : 11), { steps: 4 });
    await page.mouse.up();
    const after = await selection.boundingBox();
    assert.ok(after && after.width > before.width + 10 && after.height > before.height + 10, corner);
    assert.ok(Math.abs(after.x + (left ? after.width : 0) - before.x - (left ? before.width : 0)) <= 1);
    assert.ok(Math.abs(after.y + (top ? after.height : 0) - before.y - (top ? before.height : 0)) <= 1);
  }
  await page.mouse.click(box.x + box.width * .95, box.y + box.height * .95);
  assert.equal(await selection.count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Usar esta área' }).isEnabled(), false);
  await page.getByRole('button', { name: 'Pantalla vertical', exact: true }).click();
  const portraitBox = await stage.boundingBox();
  assert.ok(Math.abs(portraitBox.width / portraitBox.height - 9 / 16) < .02);
  assert.equal(await page.getByRole('button', { name: 'Usar esta área' }).isEnabled(), false);
  await page.getByRole('button', { name: 'Pantallas', exact: true }).click();
  await page.getByRole('button', { name: 'Actualizar fuentes', exact: true }).click();
  await page.locator('.source-tile').nth(1).waitFor({ state: 'detached' });
  await first.waitFor();
  const singleScreen = await first.boundingBox();
  assert.ok(Math.abs(singleScreen.width - panels[0].width) < 2, 'Una pantalla conserva el ancho del catálogo');
  await page.getByRole('button', { name: 'Ventanas', exact: true }).click();
  assert.equal(await page.locator('.source-tile').count(), 12);
  const windowCard = await first.boundingBox();
  assert.ok(Math.abs(windowCard.width - singleScreen.width) < 2 && Math.abs(windowCard.height - singleScreen.height) < 2, 'Pantallas y Ventanas deben usar tarjetas del mismo tamaño');
  await page.getByRole('button', { name: 'Actualizar fuentes', exact: true }).click();
  await page.getByRole('alert').getByText('No se pudieron cargar las fuentes.').waitFor();
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await page.getByText(/^No hay ventanas disponibles/).waitFor();
  await page.getByRole('button', { name: 'Actualizar', exact: true }).click();
  await page.locator('.source-tile').nth(11).waitFor();
  await zoom(1.5);
  assert.equal(await page.locator('.source-page').evaluate(element => element.scrollWidth <= element.clientWidth + 1), true);
  const sourceTabs = page.getByRole('group', { name: 'Tipo de captura' });
  const tabsBefore = await sourceTabs.boundingBox();
  const list = page.locator('.source-results');
  await list.evaluate(element => { element.scrollTop = element.scrollHeight; });
  assert.equal(await list.evaluate(element => element.scrollTop > 0 && element.scrollWidth <= element.clientWidth + 1), true);
  assert.deepEqual(await sourceTabs.boundingBox(), tabsBefore, 'Los modos deben permanecer visibles mientras se recorren las ventanas');
  await page.getByRole('button', { name: 'Seleccionar área', exact: true }).click();
  const confirmBox = await page.getByRole('button', { name: 'Usar esta área' }).boundingBox();
  assert.ok(confirmBox.y + confirmBox.height <= await page.evaluate(() => innerHeight), 'La confirmación del área debe quedar a la vista');
  await zoom(1);
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  for (const [theme, factor] of [['light', 1], ['dark', 1.5]]) {
    await zoom(factor);
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
    const camera = page.getByRole('button', { name: 'Seleccionar cámara', exact: true });
    const mic = page.getByRole('button', { name: 'Seleccionar micrófono', exact: true });
    const record = page.getByRole('button', { name: 'Iniciar grabación', exact: true });
    const beforeRecord = await record.boundingBox();

    await camera.click();
    const cameraOptions = page.getByRole('group', { name: 'Dispositivos de cámara' });
    assert.equal(await cameraOptions.getByRole('button').count(), 15);
    assert.equal(await mic.count(), 1, 'Las opciones se despliegan en el panel principal');
    assert.equal(await camera.getAttribute('aria-expanded'), 'true');
    await cameraOptions.evaluate(async list => {
      await Promise.all(list.closest('.device-disclosure').getAnimations().map(animation => animation.finished));
    });
    const geometry = await cameraOptions.evaluate(list => {
      const bounds = list.getBoundingClientRect();
      const picker = list.closest('.device-picker').getBoundingClientRect();
      const recorder = document.querySelector('.record-button').getBoundingClientRect();
      const micRow = document.querySelector('.device-with-meter').getBoundingClientRect();
      const cameraRow = document.querySelector('.recording-device-row').getBoundingClientRect();
      const names = [...list.querySelectorAll('.device-option-name strong')];
      const overflows = names.filter(name => {
        const range = document.createRange(); range.selectNodeContents(name);
        const box = name.closest('button').getBoundingClientRect();
        return [...range.getClientRects()].some(rect => rect.right > box.right + 1 || rect.left < box.left - 1 || rect.bottom > box.bottom + 1);
      });
      return { top: picker.top, bottom: picker.bottom, recordTop: recorder.top, cameraBottom: cameraRow.bottom, micTop: micRow.top, listHeight: bounds.height, wide: list.scrollWidth > list.clientWidth + 1, overflowing: overflows.length, scrolls: list.scrollHeight > list.clientHeight };
    });
    assert.ok(geometry.listHeight >= 34 && geometry.scrolls && !geometry.wide && geometry.top >= geometry.cameraBottom - 1 && geometry.bottom <= geometry.micTop + 1 && geometry.bottom < geometry.recordTop && !geometry.overflowing, JSON.stringify({ factor, beforeRecord, geometry }));
    if (factor === 1) assert.ok((await record.boundingBox()).y > beforeRecord.y);
    await camera.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.equal(await page.getByRole('searchbox', { name: 'Buscar dispositivo' }).evaluate(element => element === document.activeElement), true);
    await page.keyboard.press('Escape');
    assert.equal(await camera.evaluate(element => element === document.activeElement), true);
    await camera.click();
    await mic.click();
    assert.equal(await camera.getAttribute('aria-expanded'), 'false');
    assert.equal(await mic.getAttribute('aria-expanded'), 'true');
    const micOptions = page.getByRole('group', { name: 'Dispositivos de micrófono' });
    await page.getByRole('searchbox', { name: 'Buscar dispositivo' }).fill('Sin coincidencia');
    await micOptions.getByText('No se encontraron dispositivos.').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await mic.evaluate(element => element === document.activeElement), true);
  }
  await zoom(1);
  await page.getByRole('button', { name: 'Seleccionar micrófono', exact: true }).click();
  await page.getByRole('button', { name: /^Dispositivo 5/ }).click();
  await page.waitForFunction(async () => (await window.desktop.config()).settings.micId === 'audioinput-4');
  await page.locator('.source-card').click();
  await page.getByRole('button', { name: 'Seleccionar área', exact: true }).click();
  await stage.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await page.getByRole('button', { name: 'Usar esta área', exact: true }).click();
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
  await page.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
  await zoom(1.5);
  const controls = page.locator('.controller-buttons');
  const before = await controls.boundingBox();
  const more = page.getByRole('button', { name: 'Más opciones', exact: true });
  await more.click();
  const menu = page.getByRole('menu', { name: 'Más opciones de captura' });
  const menuBox = await menu.boundingBox();
  assert.ok(menuBox.y + menuBox.height <= before.y, 'Las opciones deben quedar fuera de los botones de grabación');
  assert.deepEqual(await controls.boundingBox(), before);
  assert.ok(before.y + before.height <= await page.evaluate(() => innerHeight), 'Los controles deben entrar en la ventana con zoom');
  await page.keyboard.press('ArrowRight');
  assert.equal(await menu.getByRole('menuitem', { name: 'Ajustes' }).evaluate(element => element === document.activeElement), true);
  await page.keyboard.press('Escape');
  assert.equal(await more.getAttribute('aria-expanded'), 'false');
  await zoom(1);
  await page.evaluate(() => {
    const watcher = new MutationObserver(() => {
      const loading = document.querySelector('.preview-content > .editor-loading');
      const indicator = loading?.querySelector('.editor-loading-status');
      const icon = indicator?.querySelector('.editor-loading-icon');
      if (!indicator || !icon) return;
      const viewport = loading.parentElement.getBoundingClientRect();
      const status = indicator.getBoundingClientRect();
      window.captureLoading = {
        offsetX: Math.abs(status.x + status.width / 2 - viewport.x - viewport.width / 2),
        offsetY: Math.abs(status.y + status.height / 2 - viewport.y - viewport.height / 2),
        animation: getComputedStyle(icon, '::before').animationName,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        status: indicator.querySelector('[role="status"]')?.textContent,
      };
      watcher.disconnect();
    });
    watcher.observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'Detener', exact: true }).click();
  await page.waitForFunction(() => !!window.captureLoading);
  const loading = await page.evaluate(() => window.captureLoading);
  assert.ok(loading.offsetX < 2 && loading.offsetY < 2, JSON.stringify(loading));
  assert.equal(loading.animation, loading.reducedMotion ? 'none' : 'editor-loading-spin');
  assert.ok(loading.status);
  await page.getByRole('heading', { name: 'Así quedó tu grabación' }).waitFor();
  const player = page.locator('.final-video');
  await page.waitForFunction(() => document.querySelector('.final-video')?.videoWidth > 0);
  const recordedRatio = await player.evaluate(video => video.videoWidth / video.videoHeight);
  assert.ok(Math.abs(recordedRatio - (16 / 9) * .52 / .5) < .03, `La grabación debe respetar el área marcada: ${recordedRatio}`);
  await fs.writeFile(path.join(output, 'results.json'), JSON.stringify({ passed: true, screenWidths: panels.map(panel => panel.width), singleScreenWidth: singleScreen.width, windowWidth: windowCard.width, cropCornerRadius: 0, controllerPosition: before, menuPosition: menuBox, loading }, null, 2));
  console.log('PASS capture selectors, 150% zoom, crop, keyboard, device persistence and floating controls', output);
} finally {
  await app.evaluate(({ app }) => app.exit(0)).catch(() => {});
  await app.close().catch(() => {});
}

async function expectNativeNotice(app, message) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await app.evaluate((_, expected) => globalThis.captureNotices.some(notice => notice.content === expected), message)) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.fail(`No se recibió el aviso de Windows: ${message}`);
}
