import { _electron as electron } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import ffmpeg from 'ffmpeg-static';

const output = path.resolve(`test-results/audio-playback-${Date.now()}`), profile = path.join(output, 'profile');
await fs.mkdir(path.join(profile, 'videos', 'recordings'), { recursive: true });
const id = randomUUID(), filename = `${id}.webm`, source = path.join(profile, 'videos', 'recordings', filename);
const run = args => { const result = spawnSync(ffmpeg, args, { windowsHide: true, encoding: 'utf8' }); assert.equal(result.status, 0, result.stderr); return result.stderr; };
run(['-v', 'error', '-f', 'lavfi', '-i', 'color=s=320x180:r=15:d=3', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3:sample_rate=48000', '-af', 'volume=2,pan=stereo|c0=c0|c1=0*c0', '-c:v', 'libvpx', '-deadline', 'realtime', '-c:a', 'libopus', source]);
const hash = async () => createHash('sha256').update(await fs.readFile(source)).digest('hex');
const originalHash = await hash();
await fs.writeFile(path.join(profile, 'videos', 'recordings.json'), JSON.stringify([{ id, title: 'Audio QA', filename, saved: true, createdAt: new Date().toISOString(), duration: 3, size: (await fs.stat(source)).size, cuts: [] }]));
const peak = file => Number(/max_volume:\s*(-?[\d.]+) dB/.exec(run(['-hide_banner', '-i', file, '-vn', '-af', 'volumedetect', '-f', 'null', 'NUL']))?.[1]);
function checkChannels(file) {
  const log = run(['-hide_banner', '-i', file, '-vn', '-af', 'astats=reset=0', '-f', 'null', 'NUL']);
  const peaks = [...log.matchAll(/Peak level dB: ([-\w.]+)/g)].map(match => Number(match[1]));
  assert.ok(peaks[0] > -60 && peaks[1] > -60 && Math.abs(peaks[0] - peaks[1]) < 1, `Ambos canales deben conservar la voz: ${peaks}`);
}
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' }; delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(40000);
  await page.getByRole('button', { name: 'Biblioteca', exact: true }).click();
  await page.getByRole('button', { name: 'Reproducir Audio QA', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.final-video')?.readyState >= 2);
  const proxy = path.join(os.tmpdir(), 'LocalRecorder', 'editor-preview', `${id}.mp4`), proxyPeak = peak(proxy);
  console.log('PEAK', { source: peak(source), preview: proxyPeak });
  assert.ok(proxyPeak >= -5.5 && proxyPeak <= -1, `Nivel de vista previa fuera del margen audible sin saturación: ${proxyPeak} dB.`);
  checkChannels(proxy);
  const destination = path.join(output, 'audible.mp4');
  await app.evaluate(({ dialog }, file) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: file }); }, destination);
  await page.getByRole('button', { name: 'Descargar MP4', exact: true }).click();
  await page.getByText(/MP4 exportado:/).waitFor();
  const exportPeak = peak(destination); console.log('EXPORT_PEAK', exportPeak);
  assert.ok(exportPeak >= -5.5 && exportPeak <= -1, 'El MP4 debe conservar un nivel audible con margen para AAC.');
  checkChannels(destination);
  await page.evaluate(id => window.desktop.saveEdits(id, [{ start: 1, end: 1.5 }, { start: 2, end: 2.3 }]), id);
  await page.reload(); await page.getByRole('button', { name: 'Biblioteca', exact: true }).click();
  await page.getByRole('button', { name: 'Reproducir Audio QA', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.final-video')?.readyState >= 2);
  await page.getByRole('button', { name: 'Descargar MP4 editado', exact: true }).click();
  await page.getByText(/MP4 exportado:/).waitFor();
  assert.ok(peak(destination) >= -5.5 && peak(destination) <= -1, 'Los cortes no deben quitar la normalización del audio.');
  checkChannels(destination);
  assert.equal(await hash(), originalHash, 'El original debe conservarse intacto.');
  console.log('PASS Audio audible en vista previa y MP4, con y sin cortes; original intacto.');
} finally { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
