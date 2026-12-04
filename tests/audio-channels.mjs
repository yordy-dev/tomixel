import { _electron as electron } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output = path.resolve(`test-results/audio-channels-${Date.now()}`);
const profile = path.join(output, 'profile'), input = path.join(output, 'microphone.wav');
await fs.mkdir(output, { recursive: true });
const run = args => {
  const result = spawnSync(ffmpeg, args, { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr); return result.stderr;
};
if (process.env.TOMIXEL_VOICE_FIXTURE) run(['-v', 'error', '-i', process.env.TOMIXEL_VOICE_FIXTURE, '-vn', '-ac', '1', '-ar', '48000', input]);
else run(['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=6:sample_rate=48000', '-af', 'volume=2', input]);
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' };
delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${input}`], env, chromiumSandbox: true });
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(40000);
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.evaluate(async () => {
    const config = await window.desktop.config();
    await window.desktop.setSettings({ ...config.settings, cameraEnabled: false, micEnabled: true, systemAudio: false, echoCancellation: false, autoGainControl: false, neuralNoiseSuppression: true, countdown: 0, autoSave: false });
  });
  await page.reload();
  for (let take = 0; take < 2; take++) {
    await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).click();
    await page.getByRole('button', { name: 'Pausar', exact: true }).waitFor();
    await page.waitForTimeout(4000);
    if (take) {
      await page.getByRole('button', { name: 'Pausar', exact: true }).click();
      await page.getByRole('button', { name: 'Reanudar', exact: true }).click();
      await page.getByRole('button', { name: 'Silenciar micrófono', exact: true }).click();
      await page.getByRole('button', { name: 'Activar micrófono', exact: true }).click();
    }
    await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Detener', exact: true }).click();
    await page.getByRole('heading', { name: 'Así quedó tu grabación' }).waitFor();
    const recording = (await page.evaluate(() => window.desktop.library()))[0];
    const source = path.join(profile, 'videos', '.pending', recording.filename);
    const log = run(['-hide_banner', '-i', source, '-vn', '-af', 'astats=reset=0', '-f', 'null', 'NUL']);
    const peaks = [...log.matchAll(/Peak level dB: ([-\w.]+)/g)].map(match => Number(match[1]));
    console.log('RECORDED_CHANNEL_PEAKS', take + 1, peaks, source);
    assert.ok(peaks.length >= 3 && peaks[0] > -60 && peaks[1] > -60, 'La voz debe oírse en ambos canales del WebM, incluso con supresión inteligente.');
    assert.ok(Math.abs(peaks[0] - peaks[1]) < 1, 'La voz del micrófono debe quedar centrada.');
    if (!take) await page.getByRole('button', { name: 'Grabar otra vez', exact: true }).click();
  }
  console.log('PASS Grabación real del motor con voz centrada en ambos canales.');
} finally { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
