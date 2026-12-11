import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const output = path.resolve(`test-results/panel-settings-${Date.now()}`), profile = path.join(output, 'profile');
await fs.mkdir(profile, { recursive: true });
await fs.writeFile(path.join(profile, 'settings.json'), JSON.stringify({ schemaVersion: 11, settings: { onboardingVersion: 5, cameraEnabled: false, micEnabled: false, theme: 'light' } }));
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' }; delete env.ELECTRON_RUN_AS_NODE;
const results = [], errors = [];
let app;
const launch = () => electron.launch({ args: ['.'], env, chromiumSandbox: true });
const bounds = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel')?.getBounds());
const pass = (name, details = true) => { results.push({ name, details }); console.log('PASS', name); };
async function homeFits(page) {
  const fit = await page.locator('.recorder-panel').evaluate(el => {
    const footer = el.querySelector('.panel-footer').getBoundingClientRect(), shell = el.closest('.app-shell').getBoundingClientRect();
    return { horizontal: el.scrollWidth <= el.clientWidth, footerVisible: footer.bottom <= shell.bottom, noVerticalScroll: el.scrollHeight <= el.clientHeight };
  });
  assert.ok(fit.horizontal && fit.footerVisible && fit.noVerticalScroll, JSON.stringify(fit)); return fit;
}
try {
  app = await launch(); let page = await app.firstWindow(); page.setDefaultTimeout(20000);
  page.on('pageerror', e => errors.push(e.message));
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  const initial = await bounds(); assert.equal(initial.width, 360); assert.equal(initial.height, 480);
  assert.equal(await page.getByText('Diagnóstico previo', { exact: true }).count(), 0);
  assert.equal(await page.locator('.eyebrow').count(), 0);
  assert.deepEqual(await page.locator('.panel-footer button').allTextContents(), ['Ajustes', 'Teleprompter', 'Ayuda', 'Biblioteca']);
  await page.waitForFunction(() => !document.querySelector('.preparation-status'));
  pass('Inicio intermedio real: 360×480, cuatro accesos y controles sin recortes', await homeFits(page));

  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  await page.getByRole('heading', { name: 'Grabación', exact: true }).waitFor();
  assert.deepEqual(await page.locator('.settings-nav button').allTextContents(), ['Grabación', 'Cámara', 'Audio', 'Teleprompter', 'Atajos', 'General']);
  assert.equal(await page.getByLabel('FPS de pantalla').isVisible(), true);
  assert.equal(await page.getByLabel('Resolución del MP4').isVisible(), true);
  await page.getByLabel('Resolución del MP4').selectOption('1440p');
  await page.waitForFunction(async () => (await window.desktop.config()).settings.captureResolution === '1440p');
  await page.getByText('Opciones de los controles', { exact: true }).click();
  assert.equal(await page.getByRole('switch', { name: 'Mostrar controles', exact: true }).isVisible(), true);
  pass('Grabación reúne calidad, FPS, resolución y controles sin perder preferencias');

  await page.getByRole('button', { name: 'Cámara', exact: true }).click();
  assert.equal(await page.locator('.settings-content video').count(), 0);
  assert.equal(await page.getByRole('group', { name: 'Marcos de cámara' }).isVisible(), true);
  assert.equal(await page.getByRole('slider', { name: 'Brillo', exact: true }).isVisible(), false);
  await page.getByText('Luz y color manual', { exact: true }).click();
  assert.equal(await page.getByRole('slider', { name: 'Brillo', exact: true }).isVisible(), true);
  pass('Marcos visibles, siluetas y luz manual desplegable');

  await page.getByRole('button', { name: 'Audio', exact: true }).click();
  assert.equal(await page.getByLabel('Dispositivo de micrófono').isVisible(), true);
  assert.equal(await page.getByRole('slider', { name: 'Volumen del micrófono', exact: true }).isVisible(), true);
  assert.equal(await page.getByText('Acondicionamiento adaptativo', { exact: true }).isVisible(), false);
  await page.getByText('Diagnóstico del dispositivo', { exact: true }).click();
  assert.equal(await page.getByText('Acondicionamiento adaptativo', { exact: true }).isVisible(), true);
  pass('Audio conserva perfiles, volumen y diagnóstico avanzado');

  await page.getByRole('button', { name: 'Teleprompter', exact: true }).click();
  await page.getByRole('textbox', { name: 'Texto del teleprompter' }).fill('Guion de prueba de organización.');
  await page.getByRole('heading', { name: 'Teleprompter', exact: true }).click();
  await page.waitForFunction(async () => (await window.desktop.config()).settings.teleprompterText === 'Guion de prueba de organización.');
  pass('Texto del teleprompter sigue siendo editable y persistente');

  await page.getByRole('button', { name: 'Atajos', exact: true }).click();
  await page.getByRole('button', { name: 'Cambiar Zoom 150%', exact: true }).click();
  await page.getByRole('button', { name: 'Cambiar Zoom 150%', exact: true }).press('Control+J');
  await page.getByRole('button', { name: 'Guardar atajos', exact: true }).click();
  await page.waitForFunction(async () => (await window.desktop.config()).settings.shortcuts.zoom150 === 'Control+J');
  pass('Atajos conservan captura, validación y guardado');

  await page.getByRole('button', { name: 'General', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: 'Cambiar carpeta', exact: true }).isVisible(), true);
  assert.equal(await page.getByRole('button', { name: 'Limpiar caché del editor', exact: true }).isVisible(), true);
  await page.getByLabel('Tema', { exact: true }).selectOption('dark');
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  await page.waitForFunction(() => !document.querySelector('.preparation-status'));
  pass('General agrupa tema y archivos; Inicio cabe también en oscuro', await homeFits(page));
  assert.deepEqual(await bounds(), initial, 'Volver desde Ajustes debe conservar tamaño y posición de Inicio.');

  await page.waitForTimeout(200);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel').webContents.send('navigate', 'repeat-tutorial'));
  await page.getByRole('button', { name: 'Ver recorrido', exact: true }).click();
  for (let step = 1; step <= 5; step++) {
    await page.getByText(`Paso ${step} de 5`, { exact: true }).waitFor();
    console.log('CHECK tutorial step', step);
    await page.waitForFunction(() => {
      const focus = document.querySelector('.tour-focus')?.getBoundingClientRect(), card = document.querySelector('.tour-card')?.getBoundingClientRect();
      return focus && card && card.top >= 0 && card.left >= 0 && card.bottom <= innerHeight && card.right <= innerWidth && (card.bottom <= focus.top || card.top >= focus.bottom || card.right <= focus.left || card.left >= focus.right);
    }).catch(async error => { console.log('Tutorial layout failure', step, await page.evaluate(() => ({ window: [innerWidth, innerHeight], focus: document.querySelector('.tour-focus')?.getBoundingClientRect().toJSON(), card: document.querySelector('.tour-card')?.getBoundingClientRect().toJSON() }))); throw error; });
    if (step === 4) {
      const target = await page.locator('[data-tour="record"]').boundingBox(), focus = await page.locator('.tour-focus').boundingBox();
      assert.ok(Math.abs(target.y - focus.y - 6) < 2, 'El paso 4 debe señalar el botón Iniciar grabación.');
    }
    await page.getByRole('button', { name: step === 5 ? 'Listo' : 'Siguiente', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  assert.deepEqual(await bounds(), initial);
  pass('Tutorial completo sin cubrir sus objetivos; al terminar vuelve al inicio intermedio');

  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.getTitle() === 'Tomixel').webContents.send('navigate', 'settings-video'));
  await page.getByRole('heading', { name: 'Grabación', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Volver', exact: true }).click();
  pass('Ruta anterior settings-video sigue llegando a Grabación');
  await app.evaluate(({ app }) => app.exit(0)); await app.close().catch(() => {});
  app = await launch(); page = await app.firstWindow();
  await page.getByRole('button', { name: 'Iniciar grabación', exact: true }).waitFor();
  const restored = await page.evaluate(() => window.desktop.config());
  assert.equal(restored.settings.captureResolution, '1440p'); assert.equal(restored.settings.theme, 'dark'); assert.equal(restored.settings.shortcuts.zoom150, 'Control+J');
  assert.equal(restored.settings.teleprompterText, 'Guion de prueba de organización.');
  pass('Preferencias conservadas al reiniciar', await bounds()); assert.deepEqual(errors, []);
} finally {
  if (app) { await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await app.close().catch(() => {}); }
  await fs.writeFile(path.join(output, 'result.json'), JSON.stringify({ results, errors }, null, 2));
}
