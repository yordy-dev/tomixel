import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

const output = path.resolve(`test-results/teleprompter-${Date.now()}`), profile = path.join(output, 'profile');
await fs.mkdir(output, { recursive: true });
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' };
delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe');
function nativeMouse(body) {
  const result = spawnSync(powershell, ['-NoProfile', '-Command', `
    Add-Type 'using System; using System.Runtime.InteropServices; public static class PromptMouse { [StructLayout(LayoutKind.Sequential)] public struct Point { public int x,y; public Point(int x,int y){this.x=x;this.y=y;} } [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(Point p); [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h,uint f); [DllImport("user32.dll")] public static extern bool GetWindowDisplayAffinity(IntPtr h,out uint a); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr e); }';
    ${body}
  `], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const promptState = () => app.evaluate(({ BrowserWindow }) => {
  const win = BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel Teleprompter');
  return win ? { visible: win.isVisible(), bounds: win.getBounds(), handle: win.getNativeWindowHandle().readUInt32LE(0) } : null;
});
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(30000);
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.evaluate(async () => {
    const config = await window.desktop.config();
    await window.desktop.setSettings({ ...config.settings, cameraEnabled: false, micEnabled: false, countdown: 0, autoSave: false, cursorEffects: false, teleprompterText: 'Guion de prueba. '.repeat(150) });
    await window.desktop.showTeleprompter(); await window.desktop.hideTeleprompter();
  });
  await page.waitForTimeout(600);
  assert.equal((await promptState())?.visible, false, 'Una apertura pendiente no debe reaparecer después de ocultar el guion.');
  console.log('PASS Apertura pendiente cancelada.');
  await page.evaluate(() => window.desktop.showTeleprompter());
  const prompt = app.windows().find(w => w.url().endsWith('#teleprompter'));
  assert.ok(prompt); await prompt.getByText('Teleprompter', { exact: true }).waitFor();
  await prompt.locator('.teleprompter-content').evaluate(element => { element.scrollTop = 135; element.dispatchEvent(new Event('scroll')); });
  await app.evaluate(({ BrowserWindow, screen }) => {
    const bounds = screen.getPrimaryDisplay().bounds;
    const background = new BrowserWindow({ ...bounds, frame: false, skipTaskbar: true, backgroundColor: '#2a6d96', show: false });
    globalThis.__promptBackground = background;
    void background.loadURL('data:text/html,<body style="margin:0;height:100vh;background:%232a6d96"><script>window.clicks=0;window.wheels=0;document.addEventListener("click",()=>window.clicks++);document.addEventListener("wheel",()=>window.wheels++);</script></body>').then(() => { background.show(); background.focus(); });
    BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel Teleprompter').setBounds({ x: bounds.x + 180, y: bounds.y + 180, width: 360, height: 330 });
  });
  await page.waitForTimeout(300);
  nativeMouse(`[PromptMouse]::SetCursorPos(320,320) | Out-Null; Start-Sleep -Milliseconds 100; [PromptMouse]::mouse_event(2,0,0,0,[System.UIntPtr]::Zero); [PromptMouse]::mouse_event(4,0,0,0,[System.UIntPtr]::Zero); [PromptMouse]::mouse_event(2048,0,0,120,[System.UIntPtr]::Zero);`);
  const through = await app.evaluate(() => globalThis.__promptBackground.webContents.executeJavaScript('({clicks:window.clicks,wheels:window.wheels})'));
  assert.ok(through.clicks > 0 && through.wheels > 0, `El guion debe dejar pasar clics y rueda: ${JSON.stringify(through)}`);
  assert.equal((await promptState()).visible, true, 'Trabajar en la ventana de fondo no debe ocultar el teleprompter.');
  const initialPrompt = await promptState();
  const nativeState = JSON.parse(nativeMouse(`[PromptMouse]::SetCursorPos(250,200) | Out-Null; Start-Sleep -Milliseconds 100; $top=[PromptMouse]::GetAncestor([PromptMouse]::WindowFromPoint([PromptMouse+Point]::new(250,200)),2); $affinity=0; [void][PromptMouse]::GetWindowDisplayAffinity([IntPtr]${initialPrompt.handle},[ref]$affinity); @{top=$top.ToInt64();affinity=$affinity} | ConvertTo-Json -Compress;`));
  assert.equal(nativeState.top, initialPrompt.handle, 'El encabezado debe seguir encima de la aplicación de fondo después de enfocarla.');
  assert.equal(nativeState.affinity, 0x11, 'Windows debe excluir el guion de la captura, sin sustituirlo por negro.');
  console.log('PASS Clic y rueda llegan al fondo; el guion permanece encima y protegido.');
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
  await page.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
  await page.waitForTimeout(1000);
  await page.evaluate(async () => { await window.desktop.hideTeleprompter(); await window.desktop.showTeleprompter(); });
  await page.waitForTimeout(300);
  await prompt.getByRole('button', { name: 'Leer', exact: true }).click();
  await page.waitForTimeout(250);
  const scrollBeforeWheel = await prompt.locator('.teleprompter-content').evaluate(el => el.scrollTop);
  const wheelBounds = (await promptState()).bounds;
  const wheelAtHeader = data => nativeMouse(`[PromptMouse]::SetCursorPos(${wheelBounds.x + 70},${wheelBounds.y + 20}) | Out-Null; Start-Sleep -Milliseconds 100; [PromptMouse]::mouse_event(2048,0,0,${data},[System.UIntPtr]::Zero);`);
  wheelAtHeader(120);
  await prompt.getByRole('button', { name: 'Leer', exact: true }).waitFor({ timeout: 2000 });
  const scrollAfterUp = await prompt.locator('.teleprompter-content').evaluate(el => el.scrollTop);
  assert.ok(scrollAfterUp < scrollBeforeWheel - 20, 'La rueda hacia arriba sobre el encabezado debe retroceder el guion.');
  await page.waitForTimeout(200);
  assert.ok(Math.abs(await prompt.locator('.teleprompter-content').evaluate(el => el.scrollTop) - scrollAfterUp) < 2, 'La rueda debe pausar la lectura automática.');
  wheelAtHeader(4294967176);
  const scrollAfterDown = await prompt.locator('.teleprompter-content').evaluate(el => el.scrollTop);
  assert.ok(scrollAfterDown > scrollAfterUp + 20, 'La rueda hacia abajo debe avanzar el guion.');
  await prompt.getByRole('button', { name: 'Leer', exact: true }).click();
  await page.waitForTimeout(250);
  assert.ok(await prompt.locator('.teleprompter-content').evaluate(el => el.scrollTop) > scrollAfterDown, 'Leer debe continuar desde el punto ajustado con la rueda.');
  await prompt.getByRole('button', { name: 'Pausar', exact: true }).click();
  console.log('PASS Rueda en encabezado retrocede/avanza, pausa y permite continuar.');
  assert.equal(await prompt.locator('header').evaluate(el => getComputedStyle(el).getPropertyValue('-webkit-app-region')), 'no-drag', 'El guion no debe usar el contorno del arrastre nativo.');
  const before = await promptState();
  const x = before.bounds.x + 70, y = before.bounds.y + 20;
  nativeMouse(`
    [PromptMouse]::SetCursorPos(${x},${y}) | Out-Null;
    [PromptMouse]::mouse_event(2,0,0,0,[System.UIntPtr]::Zero);
    Start-Sleep -Milliseconds 100;
    for($step=1;$step -le 30;$step++){ [PromptMouse]::SetCursorPos((${x}+$step*10),(${y}+$step*4)) | Out-Null; Start-Sleep -Milliseconds 30; }
    [PromptMouse]::mouse_event(4,0,0,0,[System.UIntPtr]::Zero);
  `);
  const after = await promptState();
  assert.ok(after.bounds.x - before.bounds.x > 200 && after.bounds.y - before.bounds.y > 80, `El guion no siguió el arrastre: ${JSON.stringify({ before, after })}`);
  await page.getByRole('button', { name: 'Zoom 100%', exact: true }).click();
  await page.getByRole('button', { name: 'Zoom 150%', exact: true }).waitFor();
  assert.equal((await promptState()).visible, true, 'El zoom no debe ocultar el guion.');
  await page.waitForTimeout(800);
  await prompt.getByRole('button', { name: 'Leer', exact: true }).click();
  await page.getByRole('button', { name: 'Detener', exact: true }).click();
  await page.getByRole('heading', { name: 'Así quedó tu grabación' }).waitFor();
  assert.equal((await promptState()).visible, false, 'Detener debe ocultar el teleprompter.');
  await prompt.getByRole('button', { name: 'Leer', exact: true }).waitFor({ state: 'attached' });
  const recording = (await page.evaluate(() => window.desktop.library()))[0];
  const video = path.join(profile, 'videos', '.pending', recording.filename);
  // Measure the settled recording and drag, excluding the initial countdown transition.
  const frames = spawnSync(ffmpeg, ['-v', 'error', '-ss', '1', '-i', video, '-an', '-vf', 'crop=900:550:120:120,scale=180:110,fps=15', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'], { windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  assert.equal(frames.status, 0, frames.stderr.toString());
  const frameBytes = 180 * 110 * 3, fractions = [];
  for (let offset = 0; offset + frameBytes <= frames.stdout.length; offset += frameBytes) {
    let different = 0;
    for (let pixel = offset; pixel < offset + frameBytes; pixel += 3) if (Math.abs(frames.stdout[pixel] - 42) > 35 || Math.abs(frames.stdout[pixel + 1] - 109) > 35 || Math.abs(frames.stdout[pixel + 2] - 150) > 35) different++;
    fractions.push(different / (180 * 110));
  }
  assert.ok(fractions.length > 10);
  assert.ok(Math.max(...fractions) < .004, `La captura conserva un contorno o contenido del guion: ${Math.max(...fractions)}`);
  await page.evaluate(() => window.desktop.showTeleprompter());
  assert.equal((await promptState()).visible, true);
  assert.ok(await prompt.locator('.teleprompter-content').evaluate(el => el.scrollTop >= 130), 'Debe conservar el punto de lectura.');
  await page.waitForTimeout(250);
  const reopened = await promptState();
  await app.evaluate(({ BrowserWindow }) => {
    const script = `document.body.innerHTML='<div style="position:fixed;left:500px;top:365px;width:260px;color:white;font:20px Arial">Texto de fondo seleccionable debajo del guion. Se puede seguir trabajando.</div>'`;
    return globalThis.__promptBackground.webContents.executeJavaScript(script);
  });
  nativeMouse(`[PromptMouse]::SetCursorPos(505,380) | Out-Null; Start-Sleep -Milliseconds 100; [PromptMouse]::mouse_event(2,0,0,0,[System.UIntPtr]::Zero); for($step=1;$step -le 20;$step++){ [PromptMouse]::SetCursorPos((505+$step*9),380) | Out-Null; Start-Sleep -Milliseconds 15; }; [PromptMouse]::mouse_event(4,0,0,0,[System.UIntPtr]::Zero);`);
  const selected = await app.evaluate(() => globalThis.__promptBackground.webContents.executeJavaScript('window.getSelection().toString()'));
  assert.ok(selected.length > 4, 'Debe ser posible seleccionar texto de la aplicación de fondo bajo el guion.');
  const footerX = reopened.bounds.x + Math.round(reopened.bounds.width / 2), footerY = reopened.bounds.y + reopened.bounds.height - 26;
  nativeMouse(`[PromptMouse]::SetCursorPos(${footerX},${footerY}) | Out-Null; Start-Sleep -Milliseconds 100; [PromptMouse]::mouse_event(2,0,0,0,[System.UIntPtr]::Zero); [PromptMouse]::mouse_event(4,0,0,0,[System.UIntPtr]::Zero);`);
  await prompt.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
  console.log('PASS Selección de texto detrás y botón de lectura con clic real.');
  console.log('PASS Arrastre sin contorno en el video, detener oculta y pausa, reapertura conserva lectura.', { maxChangedFraction: Math.max(...fractions), video });
} finally { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
