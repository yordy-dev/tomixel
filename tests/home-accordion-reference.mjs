import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const profile = path.resolve('test-results/home-reference-' + Date.now());
await fs.mkdir(profile, { recursive: true });
await fs.writeFile(path.join(profile, 'settings.json'), JSON.stringify({
  schemaVersion: 12, settings: { onboardingVersion: 5, cameraEnabled: false, micEnabled: false },
}));
const env = { ...process.env, LOCAL_RECORDER_TEST_DIR: profile, LOCAL_RECORDER_PACKAGED_TEST: '1' };
delete env.ELECTRON_RUN_AS_NODE;
const app = await electron.launch({ args: ['.'], env });
async function metrics(page, selectors) {
  return page.evaluate(selectors => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    const outer = rect(selectors[0]);
    return selectors.map(selector => {
      const r = rect(selector);
      return [r.x - outer.x, r.y - outer.y, r.width, r.height].map(Math.round);
    });
  }, selectors);
}
try {
  const page = await app.firstWindow();
  await page.addInitScript(() => {
    navigator.mediaDevices.enumerateDevices = async () => ['videoinput', 'audioinput'].flatMap(kind =>
      ['USB', 'Integrado'].map((label, index) => ({ kind, label, deviceId: kind + index })));
  });
  await page.reload();
  await page.locator('.recording-device-choice').first().waitFor();
  await page.mouse.move(0, 0);
  for (const theme of ['dark', 'light']) {
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
    const actions = page.locator('.home-shell .window-actions');
    assert.equal(await actions.evaluate(el => getComputedStyle(el).opacity), '1');
    for (const name of ['Minimizar', 'Cerrar']) {
      assert.ok(await actions.getByRole('button', { name, exact: true }).isVisible());
    }
  }
  const referenceWindow = app.waitForEvent('window');
  const url = pathToFileURL(path.resolve('docs/propuestas-selector-captura/acordeon-a.html')).href;
  await app.evaluate(async ({ BrowserWindow }, url) => {
    const win = new BrowserWindow({ width: 600, height: 740, show: false });
    await win.loadURL(url);
  }, url);
  const reference = await referenceWindow;
  await reference.emulateMedia({ reducedMotion: 'reduce' });
  const actualSelectors = ['.home-shell', '.source-card', '.capture-inputs', '.record-button', '.panel-footer'];
  const referenceSelectors = ['.app', '.source', '.inputs', '.record', 'footer'];
  for (const state of ['closed', 'camera', 'mic']) {
    if (state !== 'closed') {
      const index = state === 'camera' ? 0 : 1;
      await reference.locator('.trigger').nth(index).evaluate(el => el.click());
      await page.locator('.recording-device-choice').nth(index).click();
    }
    await page.waitForTimeout(350);
    const expected = await metrics(reference, referenceSelectors);
    const actual = await metrics(page, actualSelectors);
    console.log(state, JSON.stringify(actual), JSON.stringify(expected));
    for (const [i, rect] of actual.entries()) {
      assert.ok(rect.every((value, j) => Math.abs(value - expected[i][j]) <= 2), actualSelectors[i] + ' differs');
    }
  }
} finally {
  await app.evaluate(({ app }) => app.exit(0)).catch(() => {});
  await app.close().catch(() => {});
}
