import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

await build({ entryPoints: ['electron/main/audio-level.ts'], outfile: 'test-results/audio-level-unit.cjs', bundle: true, platform: 'node', format: 'cjs', external: ['ffmpeg-static'] });
const { playbackGainDb, centeredChannelFilter } = createRequire(import.meta.url)('../test-results/audio-level-unit.cjs');

test('Quiet voice becomes audible without boosting silence or clipping healthy audio', () => {
  assert.equal(playbackGainDb(-11.7), 7.2);
  assert.equal(playbackGainDb(-13.9), 9.4);
  assert.equal(playbackGainDb(-3), 0);
  assert.equal(playbackGainDb(-1), 0);
  assert.equal(playbackGainDb(-40), 12);
  assert.equal(playbackGainDb(-91), 0);
  assert.equal(playbackGainDb(NaN), 0);
});

test('Recover a missing stereo channel without collapsing valid stereo or boosting silence', () => {
  assert.equal(centeredChannelFilter([-16, -131]), 'pan=stereo|c0=c0|c1=c0');
  assert.equal(centeredChannelFilter([-Infinity, -14]), 'pan=stereo|c0=c1|c1=c1');
  for (const peaks of [[-14, -15], [-14, -55], [-Infinity, -Infinity], [-90, -130], [-14], []]) {
    assert.equal(centeredChannelFilter(peaks), '');
  }
});
