import { chromium } from 'playwright';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
await fs.mkdir('test-results', { recursive: true });
const bundle = path.resolve('test-results/frame-painter-browser.js');
await build({ entryPoints: ['src/services/camera-frame.ts'], outfile: bundle, bundle: true, platform: 'browser', format: 'iife', globalName: 'FramePainting' });
const candidates = ['chromium_headless_shell-1234', 'chromium_headless_shell-1208'];
let executablePath;
for (const name of candidates) { const file = path.join(process.env.LOCALAPPDATA, 'ms-playwright', name, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'); if (await fs.access(file).then(() => true, () => false)) { executablePath = file; break; } }
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
try {
  const page = await browser.newPage(); await page.setContent('<canvas width="256" height="256"></canvas>'); await page.addScriptTag({ path: bundle });
  const result = await page.evaluate(() => {
    const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d'), painter = new FramePainting.CameraFramePainter();
    const bounds = { x: 16, y: 16, size: 224 }, k = bounds.size / 128;
    const paint = (context, r) => { context.fillStyle = '#204060'; context.fillRect(r.x, r.y, r.size, r.size); };
    const pixel = (x, y) => [...ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data];
    const draw = (frame, time, dark = false) => { ctx.clearRect(0, 0, 256, 256); painter.draw(ctx, frame, bounds, time, paint, dark); };
    const details = [];
    for (const frame of ['normal', 'feather', 'floating', 'glass', 'trazo', 'pulse', 'bubble', 'water']) {
      draw(frame, 0); const first = ctx.getImageData(0, 0, 256, 256).data;
      const center = pixel(128, 128), corner = pixel(0, 0);
      draw(frame, 1234, true); const second = ctx.getImageData(0, 0, 256, 256).data;
      let changed = 0; for (let i = 0; i < first.length; i += 4) if (first[i] !== second[i] || first[i + 1] !== second[i + 1] || first[i + 2] !== second[i + 2] || first[i + 3] !== second[i + 3]) changed++;
      details.push({ frame, center, corner, changed });
    }
    draw('feather', 0); const feather = { center: pixel(128, 128)[3], fade: pixel(128 + 52 * k, 128)[3], edge: pixel(128 + 58 * k, 128)[3] };
    let minimum = 255;
    for (const frame of ['bubble', 'water']) for (let time = 0; time < 22000; time += 500) {
      draw(frame, time);
      const radius = (frame === 'bubble' ? 58.2 : 56.9) * k;
      for (let a = 0; a < 180; a++) minimum = Math.min(minimum, pixel(128 + Math.cos(a / 180 * Math.PI * 2) * radius, 128 + Math.sin(a / 180 * Math.PI * 2) * radius)[3]);
    }
    ctx.fillStyle = '#bc2e38'; ctx.fillRect(0, 0, 256, 256); painter.draw(ctx, 'feather', bounds, 0, paint);
    const background = pixel(0, 0);
    const timings = {};
    for (const frame of ['glass', 'pulse', 'bubble', 'water']) { const start = performance.now(); for (let i = 0; i < 60; i++) draw(frame, i * 33); timings[frame] = (performance.now() - start) / 60; }
    return { details, feather, minimum, background, timings };
  });
  for (const item of result.details) {
    assert.deepEqual(item.center, [32, 64, 96, 255], `${item.frame}: el marco no debe teñir ni tapar el centro.`);
    assert.equal(item.corner[3], 0, `${item.frame}: no debe aparecer un recuadro opaco.`);
    assert.equal(item.changed > 0, ['glass', 'trazo', 'pulse', 'bubble', 'water'].includes(item.frame), `${item.frame}: animación o estabilidad incorrecta.`);
  }
  assert.equal(result.feather.center, 255); assert.ok(result.feather.fade > 15 && result.feather.fade < 180); assert.ok(result.feather.edge < 10, 'Fader H debe desvanecer la imagen, no agregar un halo.');
  assert.ok(result.minimum >= 245, `Bubble y Water Wave deben permanecer unidos a la imagen; alpha mínimo ${result.minimum}.`);
  assert.deepEqual(result.background, [188, 46, 56, 255], 'La máscara de Fader H no debe borrar la pantalla de fondo.');
  await fs.writeFile('test-results/camera-frame-rendering.json', JSON.stringify(result, null, 2));
  console.log('PASS Ocho marcos, cinco animaciones, centro intacto, esquinas transparentes y ausencia de huecos.', result.timings);
} finally { await browser.close(); }
