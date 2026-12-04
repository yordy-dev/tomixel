import { _electron as electron } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output = path.resolve(`test-results/camera-frame-recording-${Date.now()}`), profile = path.join(output, 'profile');
await fs.mkdir(profile, { recursive: true });
await fs.writeFile(path.join(profile, 'settings.json'), JSON.stringify({ schemaVersion: 12, settings: { cameraEnabled: false, micEnabled: false, systemAudio: false, countdown: 0, screenFps: 30, cameraAutoLight: false, cameraBrightness: 0, cameraContrast: 0, cameraTemperature: 0, cameraSaturation: 0, cameraBackground: 'none', position: 'top-left', cursorEffects: false } }));
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' }; delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
const decode = (file, start, filter) => {
  const result = spawnSync(ffmpeg, ['-v', 'error', '-ss', String(start), '-i', file, '-t', '0.6', '-vf', `${filter},scale=256:256`, '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { windowsHide: true, maxBuffer: 30 * 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr.toString()); return result.stdout;
};
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(40000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async constraints => {
      if (!constraints.video) return original(constraints);
      const c = document.createElement('canvas'); c.width = 640; c.height = 360;
      const draw = () => { const ctx = c.getContext('2d'); ctx.fillStyle = '#406080'; ctx.fillRect(0, 0, c.width, c.height); };
      draw(); const timer = setInterval(draw, 33), stream = c.captureStream(30);
      for (const track of stream.getTracks()) { const stop = track.stop.bind(track); track.stop = () => { clearInterval(timer); stop(); }; }
      return stream;
    };
  });
  await page.reload(); await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.evaluate(async () => { const c = await window.desktop.config(); await window.desktop.setSettings({ ...c.settings, cameraEnabled: true, cameraFrame: 'water' }); });
  await app.evaluate(async ({ BrowserWindow, screen }) => {
    const backdrop = new BrowserWindow({ ...screen.getPrimaryDisplay().bounds, show: false, frame: false, skipTaskbar: true, webPreferences: { sandbox: true } });
    await backdrop.loadURL('data:text/html,<title>Frame recording fixture</title><body style="margin:0;background:%23b03c50;height:100vh"></body>');
    backdrop.showInactive(); BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel').show();
  });
  await page.waitForFunction(() => { const name = document.querySelector('.source-card strong')?.textContent; return !!name && name !== 'Elegir pantalla o ventana'; });
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
  await page.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
  await page.waitForTimeout(1600);
  await page.evaluate(async () => { const c = await window.desktop.config(); await window.desktop.setSettings({ ...c.settings, cameraFrame: 'bubble' }); });
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: 'Detener', exact: true }).click();
  await page.getByRole('heading', { name: 'Así quedó tu grabación' }).waitFor();
  const item = (await page.evaluate(() => window.desktop.library()))[0], source = path.join(profile, 'videos', '.pending', item.filename);
  await page.waitForFunction(() => document.querySelector('.final-video')?.readyState >= 2);
  const size = await page.locator('.final-video').evaluate(v => [v.videoWidth, v.videoHeight]);
  const crop = `crop=ih*.25:ih*.25:ih*.025:ih*.025`;
  function check(file, time, name) {
    const data = decode(file, time, crop), stride = 256 * 256 * 3;
    assert.ok(data.length >= stride * 4, `${name}: faltan fotogramas.`);
    const center = [...data.subarray((128 * 256 + 128) * 3, (128 * 256 + 128) * 3 + 3)];
    assert.ok(center.every((v, i) => Math.abs(v - [64, 96, 128][i]) < 12), `${name}: centro de cámara incorrecto ${center}`);
    let border = 0, changed = 0;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const radius = Math.hypot(x - 128, y - 128) / 2, offset = (y * 256 + x) * 3;
      if (radius < 57.5 || radius > 61.7) continue;
      if (data[offset + 1] > 115 && data[offset + 2] > 130) border++;
      changed += Math.abs(data[offset] - data[data.length - stride + offset]);
    }
    assert.ok(border > 300, `${name}: el marco no está integrado en el archivo (${border}).`);
    assert.ok(changed > 1000, `${name}: el borde animado quedó estático (${changed}).`);
    return { center, borderPixels: border, animationDifference: changed, frames: data.length / stride };
  }
  const results = { size, water: check(source, .6, 'Water Wave WebM'), bubble: check(source, 2.2, 'Bubble WebM') };
  const destination = path.join(output, 'frames.mp4');
  await app.evaluate(({ dialog }, file) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: file }); }, destination);
  await page.getByRole('button', { name: 'Descargar MP4', exact: true }).click(); await page.getByText(/MP4 exportado:/).waitFor();
  results.mp4Water = check(destination, .6, 'Water Wave MP4'); results.mp4Bubble = check(destination, 2.2, 'Bubble MP4');
  assert.deepEqual(errors, []);
  await fs.writeFile(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
  console.log('PASS Marcos animados integrados en WebM y MP4, cambio durante grabación, centro intacto.', results);
} finally { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
