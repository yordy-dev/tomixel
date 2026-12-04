import { _electron as electron } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output = path.resolve(`test-results/recording-start-${Date.now()}`), profile = path.join(output, 'profile');
await fs.mkdir(profile, { recursive: true });
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' }; delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(30000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.evaluate(async () => { const c = await window.desktop.config(); await window.desktop.setSettings({ ...c.settings, countdown: 3, cameraEnabled: false, micEnabled: false, systemAudio: false, cursorEffects: false }); });
  await page.reload(); await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.waitForFunction(() => { const name = document.querySelector('.source-card strong')?.textContent; return !!name && name !== 'Elegir pantalla o ventana'; });
  await app.evaluate(async ({ BrowserWindow, screen }) => {
    const main = BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel');
    // Reproduce a capture backend that does not exclude the countdown window,
    // and a slow desktop transition. Correct sequencing must work in both cases.
    main.setContentProtection(false); main.setContentProtection = () => {};
    const opacity = main.setOpacity.bind(main);
    main.setOpacity = value => {
      if (value === 0 && main.getBounds().width >= screen.getPrimaryDisplay().bounds.width) {
        if (globalThis.__slowTransition) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 350);
        if (globalThis.__cancelOnStart) { globalThis.__cancelOnStart = false; main.webContents.send('command', 'stop'); }
      }
      opacity(value);
    };
    const backdrop = new BrowserWindow({ ...screen.getPrimaryDisplay().bounds, show: false, frame: false, skipTaskbar: true, webPreferences: { sandbox: true } });
    await backdrop.loadURL('data:text/html,<title>Capture fixture</title><body style="margin:0;background:%2327b8bd;height:100vh"></body>');
    backdrop.showInactive(); main.show();
  });
  async function record(mode) {
    await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
    if (mode === 'skip') { await page.getByRole('button', { name: 'Empezar ahora', exact: true }).click(); }
    await page.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Detener', exact: true }).click();
    await page.getByRole('heading', { name: 'Así quedó tu grabación' }).waitFor();
    const item = (await page.evaluate(() => window.desktop.library()))[0];
    const file = path.join(profile, 'videos', '.pending', item.filename);
    const decoded = spawnSync(ffmpeg, ['-v', 'error', '-i', file, '-t', '1', '-vf', 'crop=iw/3:ih/3:iw/3:ih/3,scale=96:96', '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { windowsHide: true, maxBuffer: 15 * 1024 * 1024 });
    assert.equal(decoded.status, 0, decoded.stderr.toString());
    const frames = [], frameSize = 96 * 96 * 3;
    for (let offset = 0; offset + frameSize <= decoded.stdout.length; offset += frameSize) {
      let red = 0;
      for (let p = offset; p < offset + frameSize; p += 3) if (decoded.stdout[p] > 150 && decoded.stdout[p + 1] < 110 && decoded.stdout[p + 2] < 130) red++;
      frames.push(red / (96 * 96));
    }
    assert.ok(frames.length >= 5, 'Debe haber video real para comprobar el inicio.');
    await fs.writeFile(path.join(output, `${mode}.json`), JSON.stringify({ id: item.id, duration: item.duration, frames }, null, 2));
    assert.ok(frames.every(red => red < .02), `${mode}: la cuenta regresiva quedó grabada en el inicio: ${JSON.stringify(frames)}`);
    await page.waitForFunction(() => document.querySelector('.final-video')?.readyState >= 2);
    const initial = await page.locator('.final-video').evaluate(video => {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 96;
      const ctx = canvas.getContext('2d'); ctx.drawImage(video, video.videoWidth / 3, video.videoHeight / 3, video.videoWidth / 3, video.videoHeight / 3, 0, 0, 96, 96);
      const data = ctx.getImageData(0, 0, 96, 96).data; let red = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 150 && data[i + 1] < 110 && data[i + 2] < 130) red++;
      return { time: video.currentTime, red: red / (96 * 96) };
    });
    assert.equal(initial.time, 0, 'La comprobacion debe revisar exactamente 00:00, sin reproducir ni adelantar.');
    assert.ok(initial.red < .02, `${mode}: la vista previa muestra el contador en 00:00: ${JSON.stringify(initial)}`);
    console.log(`PASS ${mode}: ${frames.length} fotogramas iniciales sin cuenta regresiva.`);
    await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
    await page.getByRole('button', { name: 'Borrador guardado', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Más opciones de grabación', exact: true }).click();
    await page.getByRole('button', { name: 'Grabar otra vez', exact: true }).click();
    await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  }
  await record('normal');
  await record('normal-repeat');
  await app.evaluate(() => { globalThis.__slowTransition = true; });
  await record('skip');
  await app.evaluate(() => { globalThis.__slowTransition = false; });
  await page.evaluate(async () => { const c = await window.desktop.config(); await window.desktop.setSettings({ ...c.settings, countdown: 0 }); });
  await record('zero');
  const beforeCancel = await page.evaluate(async () => (await window.desktop.library()).length);
  await app.evaluate(() => { globalThis.__cancelOnStart = true; });
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
  await page.getByRole('timer').waitFor();
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(async () => (await window.desktop.library()).length), beforeCancel, 'Cancelar durante el cambio no debe crear una grabación.');
  assert.equal(await page.locator('.controller').count(), 0);
  console.log('PASS Cancelar durante el inicio no guarda una toma ni reactiva el grabador.');
  assert.deepEqual(errors, []);
} catch (failure) {
  console.log('START_FAILURE', await app.windows()[0]?.evaluate(() => ({ text: document.body.innerText, size: [innerWidth, innerHeight] })).catch(() => null));
  throw failure;
} finally { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
