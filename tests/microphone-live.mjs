import { _electron as electron } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

const output = path.resolve('test-results/microphone-live');
await fs.mkdir(output, { recursive: true });
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: path.join(output, `profile-${Date.now()}`), LOCAL_RECORDER_PACKAGED_TEST: '1' };
delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(30000);
  await page.addInitScript(() => {
    const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async constraints => { const stream = await get(constraints); if (constraints.audio) window.__rawMic = stream; return stream; };
  });
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.evaluate(async () => { const config = await window.desktop.config(); await window.desktop.setSettings({ ...config.settings, cameraEnabled: false, micEnabled: true, systemAudio: false, countdown: 0, autoSave: false }); });
  await page.reload(); await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  console.log('READY_FOR_VOICE');
  while (true) { try { await fs.access(path.join(output, 'begin.txt')); break; } catch { await new Promise(resolve => setTimeout(resolve, 100)); } }
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
  await page.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
  await page.evaluate(() => {
    const recorder = new MediaRecorder(new MediaStream(window.__rawMic.getAudioTracks()), { mimeType: 'audio/webm;codecs=opus' });
    const chunks = []; window.__rawRecorder = recorder;
    window.__rawDone = new Promise(resolve => { recorder.ondataavailable = event => chunks.push(event.data); recorder.onstop = async () => resolve(Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))); });
    recorder.start(1000);
  });
  console.log('RECORDING_VOICE_NOW');
  await page.waitForTimeout(10000);
  const raw = await page.evaluate(async () => { window.__rawRecorder.stop(); return window.__rawDone; });
  await fs.writeFile(path.join(output, 'microphone-raw.webm'), Buffer.from(raw));
  await page.getByRole('button', { name: 'Detener', exact: true }).click();
  await page.getByRole('heading', { name: 'Así quedó tu grabación' }).waitFor();
  const recording = (await page.evaluate(() => window.desktop.library()))[0];
  const recorded = path.join(env.LOCAL_RECORDER_TEST_DIR, 'videos', '.pending', recording.filename);
  await fs.copyFile(recorded, path.join(output, 'microphone-recorded.webm'));
  for (const name of ['microphone-raw.webm', 'microphone-recorded.webm']) {
    const analysis = spawnSync(ffmpegPath, ['-hide_banner', '-i', path.join(output, name), '-vn', '-af', 'volumedetect', '-f', 'null', 'NUL'], { encoding: 'utf8', windowsHide: true });
    console.log(name, (analysis.stderr.match(/(?:mean_volume|max_volume):[^\r\n]+/g) || []).join('; '));
  }
  console.log('LIVE_DIAGNOSTIC_DONE', output);
} finally {
  await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {});
}
