import {chooseOutput} from './helpers/format-controls.mjs';
import { _electron as electron } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import ffmpeg from 'ffmpeg-static';

const output = path.resolve(`test-results/preview-layout-${Date.now()}`), profile = path.join(output, 'profile');
const folder = path.join(profile, 'videos', '.pending'), id = randomUUID(), filename = `${id}.webm`;
await fs.mkdir(folder, { recursive: true });
const source = path.join(folder, filename);
const fixture = spawnSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30:duration=20', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=20', '-c:v', 'libvpx', '-deadline', 'realtime', '-c:a', 'libopus', source], { encoding: 'utf8', windowsHide: true });
assert.equal(fixture.status, 0, fixture.stderr);
await fs.writeFile(path.join(profile, 'videos', 'recordings.json'), JSON.stringify([{ id, title: 'Vista de prueba', filename, saved: false, createdAt: new Date().toISOString(), duration: 20, size: (await fs.stat(source)).size, cuts: [] }]));
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' }; delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env, chromiumSandbox: true });
const checkActionContrast = button => button.evaluate(element => {
  const css = getComputedStyle(element);
  function luminance(color) {
    return color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
      const channel = value / 255;
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
    }).reduce((light, value, index) => light + value * [.2126, .7152, .0722][index], 0);
  }
  const levels = [luminance(css.color), luminance(css.backgroundColor)];
  return (Math.max(...levels) + .05) / (Math.min(...levels) + .05);
});
try {
  const page = await app.firstWindow(); page.setDefaultTimeout(30000);
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  const record = page.getByRole('button', { name: 'Iniciar grabación', exact: true });
  await record.waitFor();
  assert.ok(await checkActionContrast(record) >= 4.5, 'Iniciar grabación debe tener contraste de al menos 4,5:1.');
  await page.getByRole('button', { name: 'Biblioteca', exact: true }).click();
  await page.getByRole('button', { name: 'Reproducir Vista de prueba', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.final-video')?.readyState >= 2);
  await page.locator('.format-panel').waitFor();
  await page.getByRole('combobox',{name:'Formato de salida'}).click();
  for (const name of ['Vertical 9:16', 'Retrato 4:5', 'Cuadrado 1:1']) assert.equal(await page.getByRole('option',{name,exact:true}).isDisabled(), true, 'Una toma mezclada no debe inventar fuentes independientes.');
  await page.keyboard.press('Escape');

  assert.equal(await page.locator('.preview-topbar').count(), 1, 'Nombre y acciones deben estar juntos encima del video.');
  assert.equal(await page.locator('.preview-details').count(), 0, 'No debe repetirse el panel de datos debajo de la línea de tiempo.');
  const player = page.locator('.final-video');
  await page.getByRole('heading', { name: 'Así quedó tu grabación' }).hover();
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).waitFor({ state: 'hidden' });
  assert.equal(await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).isVisible(), false, 'Los controles deben ocultarse fuera del video.');
  await page.locator('.editor-player').hover();
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).waitFor();
  try { await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).waitFor({ state: 'hidden', timeout: 4500 }); }
  catch (failure) { console.log('IDLE_STATE', await page.evaluate(() => { const p = document.querySelector('.editor-player'); return { classes: p.className, focus: document.activeElement?.outerHTML.slice(0, 250), visibleFocus: p.matches(':focus-visible'), childFocus: p.matches(':has(:focus-visible)'), hover: p.matches(':hover') }; })); throw failure; }
  await player.click();
  await page.waitForFunction(() => !document.querySelector('.final-video').paused);
  await player.click();
  await page.waitForFunction(() => document.querySelector('.final-video').paused);
  await player.evaluate(el => { window.__playEvents = []; el.addEventListener('play', () => window.__playEvents.push('play')); el.addEventListener('pause', () => window.__playEvents.push('pause')); });
  await player.dblclick({ delay: 100 });
  await page.waitForFunction(() => !!document.fullscreenElement);
  assert.equal(await player.evaluate(el => el.paused), true);
  assert.deepEqual(await page.evaluate(() => window.__playEvents), [], 'El doble clic no debe cambiar Play/pausa.');
  await player.dblclick({ delay: 100 });
  await page.waitForFunction(() => !document.fullscreenElement);
  await player.click();
  await page.waitForFunction(() => !document.querySelector('.final-video').paused);
  await page.evaluate(() => { window.__playEvents = []; });
  await player.dblclick({ delay: 100 });
  await page.waitForFunction(() => !!document.fullscreenElement);
  assert.equal(await player.evaluate(el => el.paused), false);
  assert.deepEqual(await page.evaluate(() => window.__playEvents), []);
  await player.dblclick({ delay: 100 });
  await page.waitForFunction(() => !document.fullscreenElement);
  await player.click();
  await page.waitForFunction(() => document.querySelector('.final-video').paused);
  await page.locator('.editor-player').hover();
  const progressBar = page.getByRole('slider', { name: 'Posición de reproducción', exact: true });
  const progressBox = await progressBar.boundingBox(); assert.ok(progressBox);
  await page.mouse.click(progressBox.x + progressBox.width * .65, progressBox.y + progressBox.height / 2);
  await page.waitForTimeout(400);
  assert.equal(await player.evaluate(el => el.paused), true, 'La barra no debe activar el clic de la imagen.');
  assert.ok(Math.abs(await player.evaluate(el => el.currentTime) - 13) < .4);
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('.final-video').paused);
  const dragBox=await progressBar.boundingBox();assert.ok(dragBox);
  await page.mouse.move(dragBox.x + dragBox.width * .65, dragBox.y + dragBox.height / 2);
  await page.mouse.down(); await page.waitForTimeout(2500);
  assert.equal(await progressBar.isVisible(), true, 'Los controles no deben ocultarse durante el arrastre.');
  await page.mouse.move(dragBox.x + dragBox.width * .8, dragBox.y + dragBox.height / 2, { steps: 5 });
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('.final-video').paused);
  assert.ok(await player.evaluate(el => el.currentTime) > 15);
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).waitFor({ state: 'hidden', timeout: 4500 });
  await player.click(); await page.waitForFunction(() => document.querySelector('.final-video').paused);
  await page.locator('.editor-player').hover();
  console.log('PASS Clic, doble clic, progreso, arrastre y ocultación por inactividad.');
  for (const selector of ['.editor-transport', '.player-created', '.player-stats']) {
    const style = await page.locator(selector).evaluate(el => { const style = getComputedStyle(el); return { background: style.backgroundColor, image: style.backgroundImage, border: style.borderTopWidth }; });
    assert.deepEqual(style, { background: 'rgba(0, 0, 0, 0)', image: 'none', border: '0px' }, 'Los datos y controles deben dejar visible el video sin paneles de fondo.');
  }
  for (const width of [980, 760]) {
    await app.evaluate(({ BrowserWindow }, width) => BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel').setSize(width, 820), width);
    await page.waitForFunction(width=>innerWidth===width,width);await page.waitForTimeout(100);
    const layout = await page.evaluate(() => {
      const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }; };
      return { toolbar: rect('.preview-topbar'), player: rect('.editor-player'), transport: rect('.editor-transport'), created: rect('.player-created'), stats: rect('.player-stats'), timeline: rect('.timeline-editor'), overflow: document.querySelector('.preview-content').scrollWidth > document.querySelector('.preview-content').clientWidth };
    });
    assert.ok(layout.toolbar.bottom <= layout.player.y);
    for (const part of [layout.transport, layout.created, layout.stats]) assert.ok(part.x >= layout.player.x && part.right <= layout.player.right && part.y >= layout.player.y && part.bottom <= layout.player.bottom, 'Controles y datos deben quedar dentro del reproductor.');
    assert.ok(layout.stats.bottom < layout.transport.y, 'Las estadísticas superiores y la reproducción inferior no deben superponerse.');
    assert.ok(layout.stats.right < layout.created.x,'Fecha y estadísticas ocupan esquinas distintas sin superponerse.');
    assert.ok(layout.timeline.y >= layout.player.bottom);
    assert.equal(layout.overflow, false);
    const fit = await player.evaluate(el => ({fit:getComputedStyle(el).objectFit,ratio:el.videoWidth/el.videoHeight}));
    assert.equal(fit.fit,'contain','El video debe mostrarse entero sin estirarse.');assert.ok(Math.abs(fit.ratio-16/9)<.02);
  }
  await player.evaluate(el => { el.currentTime = 8; });
  await page.waitForTimeout(150);
  await page.locator('.editor-player').hover();
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).click();
  await page.waitForFunction(() => !document.querySelector('.final-video').paused);
  const beforeJump = await player.evaluate(el => el.currentTime);
  await page.getByRole('button', { name: 'Retroceder 5 segundos', exact: true }).click();
  assert.ok(Math.abs(await player.evaluate(el => el.currentTime) - (beforeJump - 5)) < .5, 'Reproduciendo debe retroceder por segundos.');
  assert.equal(await player.evaluate(el => el.paused), false, 'Retroceder durante reproducción debe mantener el video corriendo.');
  const beforeForward = await player.evaluate(el => el.currentTime);
  await page.getByRole('button', { name: 'Avanzar 5 segundos', exact: true }).click();
  assert.ok(Math.abs(await player.evaluate(el => el.currentTime) - (beforeForward + 5)) < .5);
  assert.equal(await player.evaluate(el => el.paused), false);
  const runningAt = await player.evaluate(el => el.currentTime);
  await page.waitForTimeout(200);
  assert.ok(await player.evaluate(el => el.currentTime) > runningAt + .05, 'El tiempo debe seguir avanzando después de retroceder.');
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).click();
  assert.equal(await player.evaluate(el => el.paused), true);
  const at = await player.evaluate(el => el.currentTime);
  await page.getByRole('button', { name: 'Retroceder un fotograma', exact: true }).click();
  await page.waitForTimeout(100);
  assert.ok(Math.abs(await player.evaluate(el => el.currentTime) - (at - 1 / 30)) < .015);
  assert.equal(await player.evaluate(el => el.paused), true, 'Retroceder estando pausado debe conservar la pausa.');
  await page.getByRole('button', { name: 'Avanzar un fotograma', exact: true }).click();
  assert.equal(await player.evaluate(el => el.paused), true, 'Avanzar estando pausado debe conservar la pausa.');
  await page.getByRole('button', { name: 'Pantalla completa', exact: true }).click();
  await page.waitForFunction(() => document.fullscreenElement?.classList.contains('editor-player'));
  assert.ok(await page.evaluate(() => { const rect = document.fullscreenElement.getBoundingClientRect(); return rect.x === 0 && rect.y === 0 && Math.abs(rect.width - innerWidth) < 2 && Math.abs(rect.height - innerHeight) < 2; }), 'El reproductor debe ocupar toda la pantalla.');
  await page.locator('.editor-player').hover({ position: { x: 80, y: 80 } });
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('.editor-player').hover({ position: { x: 160, y: 100 } });
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).click();
  await page.getByRole('button', { name: 'Retroceder 5 segundos', exact: true }).click();
  assert.equal(await player.evaluate(el => el.paused), false);
  await page.getByRole('button', { name: 'Reproducir o pausar', exact: true }).click();
  await page.getByRole('button', { name: 'Retroceder un fotograma', exact: true }).click();
  assert.equal(await player.evaluate(el => el.paused), true);
  await page.getByRole('button', { name: 'Salir de pantalla completa', exact: true }).click();
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.locator('.editor-player').hover();
  await page.getByRole('button', { name: 'Pantalla completa', exact: true }).click();
  await page.waitForFunction(() => !!document.fullscreenElement);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.getByRole('textbox', { name: 'Nombre de grabación', exact: true }).fill('Nombre desde arriba');
  await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
  await page.getByRole('button', { name: 'Borrador guardado', exact: true }).waitFor();
  const saved = (await page.evaluate(() => window.desktop.library())).find(r => r.id === id);
  assert.equal(saved.saved, true); assert.equal(saved.title, 'Nombre desde arriba');
  await page.getByRole('button', { name: 'Más opciones de grabación', exact: true }).click();
  for (const name of ['Capturar', 'Abrir ubicación', 'Grabar otra vez', 'Descartar grabación']) await page.getByRole('button', { name, exact: true }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('button', { name: 'Abrir ubicación', exact: true }).isVisible(), false);
  const target = path.join(output, 'exportado.mp4');
  const exportButton = page.getByRole('button', { name: 'Descargar MP4', exact: true });
  for (const theme of ['light', 'dark']) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    assert.ok(await checkActionContrast(exportButton) >= 4.5, `El botón de exportación necesita contraste en ${theme}.`);
  }
  await page.emulateMedia({ forcedColors: 'active' });
  await exportButton.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert.ok(await exportButton.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'));
  await page.emulateMedia({ forcedColors: null });
  const editorGeometry = () => page.evaluate(() => ['.editor-player', '.format-panel', '.visual-timeline'].map(selector => {
    const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
    return [x, y, width, height];
  }));
  const beforeExport = await editorGeometry();
  async function startExport(canceled) {
    await app.evaluate(({ dialog }) => { dialog.showSaveDialog = () => new Promise(resolve => { globalThis.finishExportDialog = resolve; }); });
    await exportButton.click();
    await page.getByRole('button', { name: 'Cancelar exportación', exact: true }).waitFor();
    assert.deepEqual(await editorGeometry(), beforeExport, 'Exportar no debe mover el video, el panel ni la línea de tiempo.');
    await app.evaluate(async (_, result) => {
      const deadline = Date.now() + 5000;
      while (!globalThis.finishExportDialog && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 25));
      if (!globalThis.finishExportDialog) throw new Error('No se abrió el diálogo de exportación.');
      globalThis.finishExportDialog(result);
      globalThis.finishExportDialog = null;
    }, { canceled, filePath: target });
  }
  await startExport(true);
  await page.getByText('Exportación cancelada.', { exact: true }).waitFor();
  assert.deepEqual(await editorGeometry(), beforeExport);
  await startExport(false);
  await page.getByText(/MP4 exportado:/).waitFor();
  assert.deepEqual(await editorGeometry(), beforeExport, 'El resultado del MP4 tampoco debe mover el editor.');
  await app.evaluate(({ shell }) => { shell.showItemInFolder = file => { globalThis.revealedFile = file; }; });
  await page.getByRole('button', { name: 'Mostrar archivo', exact: true }).click();
  for (let attempt = 0; attempt < 20 && !await app.evaluate(() => globalThis.revealedFile); attempt++) await page.waitForTimeout(25);
  assert.equal(await app.evaluate(() => globalThis.revealedFile), target);
  assert.ok((await fs.stat(target)).size > 0);
  assert.deepEqual((await page.evaluate(() => window.desktop.library())).find(r => r.id === id).cuts, []);
  assert.deepEqual(errors, []);
  console.log('PASS Cabecera, datos dentro del video, fotogramas, nombre, guardado y exportación; cortes intactos.');
} finally { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
