import { _electron as electron } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output = path.resolve(`test-results/camera-frame-hardware-${Date.now()}`), profile = path.join(output, 'profile');
await fs.mkdir(profile, { recursive: true });
await fs.writeFile(path.join(profile, 'settings.json'), JSON.stringify({ schemaVersion: 12, settings: { cameraEnabled: true, micEnabled: false, systemAudio: false, countdown: 0, screenFps: 30, cameraFps: 30, cameraResolution: 1080, cameraBackground: 'none', cameraAutoLight: false, cursorEffects: false } }));
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' }; delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(40000);
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async constraints => {
      const stream = await original(constraints);
      if (constraints.video && !constraints.video.mandatory) window.__realCamera = stream;
      return stream;
    };
  });
  await page.reload(); await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.waitForFunction(() => window.__realCamera?.getVideoTracks()[0]?.readyState === 'live');
  const device = await page.evaluate(() => window.__realCamera.getVideoTracks()[0].getSettings());
  await page.waitForFunction(() => { const name = document.querySelector('.source-card strong')?.textContent; return !!name && name !== 'Elegir pantalla o ventana'; });
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
  await page.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
  const results = { device, segments: [] }, begun = Date.now();
  for (const cameraFrame of ['normal', 'bubble', 'water']) {
    await page.evaluate(async cameraFrame => { const c = await window.desktop.config(); await window.desktop.setSettings({ ...c.settings, cameraFrame }); }, cameraFrame);
    const start = (Date.now() - begun) / 1000;
    await page.waitForTimeout(600);
    const bubble = app.windows().find(w => w.url().endsWith('#bubble'));
    assert.ok(bubble);
    const latency = [];
    for (let i = 0; i < 12; i++) {
      latency.push(await bubble.locator('.bubble-visual canvas').evaluate(c => Number(c.dataset.cameraRelayLatencyMs)));
      await page.waitForTimeout(180);
    }
    results.segments.push({ frame: cameraFrame, start, end: (Date.now() - begun) / 1000, relayMedianMs: latency.sort((a, b) => a - b)[6], relayMaxMs: Math.max(...latency) });
  }
  await page.getByRole('button', { name: 'Detener', exact: true }).click(); await page.getByRole('heading', { name: 'Así quedó tu grabación' }).waitFor();
  const item = (await page.evaluate(() => window.desktop.library()))[0], file = path.join(profile, 'videos', '.pending', item.filename);
  for (const segment of results.segments) {
    const duration = segment.end - segment.start - .9;
    const decoded = spawnSync(ffmpeg, ['-hide_banner', '-ss', String(segment.start + .6), '-i', file, '-t', String(duration), '-vf', 'scale=16:16,showinfo', '-vsync', '0', '-f', 'null', 'NUL'], { windowsHide: true, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    assert.equal(decoded.status, 0, decoded.stderr);
    const times = [...decoded.stderr.matchAll(/\bn:\s*\d+\s+pts:\s*\S+\s+pts_time:([\d.e+-]+)/g)].map(match => Number(match[1])).filter(time => time >= 0 && time < duration);
    assert.ok(times.length >= 5, 'Se necesitan fotogramas decodificados para medir la cadencia.');
    segment.recordedFps = (times.length - 1) / (times.at(-1) - times[0]);
    assert.ok(segment.relayMedianMs < 350, `La burbuja acumuló latencia con ${segment.frame}.`);
  }
  const baseline = results.segments[0].recordedFps;
  for (const segment of results.segments.slice(1)) assert.ok(segment.recordedFps >= baseline * .8, `${segment.frame} redujo demasiado la cadencia frente a Normal.`);
  await fs.writeFile(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
  console.log('PASS Cámara real: cadencia comparada Normal/Bubble/Water Wave y latencia de transporte.', results);
} finally { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
