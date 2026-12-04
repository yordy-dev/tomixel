import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
await fs.mkdir('test-results', { recursive: true });
await build({ stdin: { contents: 'export { defaults } from "./shared/types"; export { validateSettings } from "./electron/main/settings";', resolveDir: process.cwd() }, outfile: 'test-results/camera-frames-unit.cjs', bundle: true, platform: 'node', format: 'cjs', external: ['electron'] });
const { defaults, validateSettings } = createRequire(import.meta.url)('../test-results/camera-frames-unit.cjs');
test('Camera frame defaults to Normal and only accepts the eight approved designs', () => {
  assert.equal(defaults.cameraFrame, 'normal');
  for (const cameraFrame of ['normal', 'feather', 'floating', 'glass', 'trazo', 'pulse', 'bubble', 'water']) assert.equal(validateSettings({ ...defaults, cameraFrame }).cameraFrame, cameraFrame);
  for (const cameraFrame of ['prisma', 'circuit', 'bubbles', '', null, 7, '<script>']) assert.throws(() => validateSettings({ ...defaults, cameraFrame }));
});
