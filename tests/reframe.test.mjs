import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
await build({ entryPoints: ['shared/reframe.ts'], outfile: 'test-results/reframe.cjs', bundle: true, platform: 'node', format: 'cjs' });
const { defaultFormat, normalizeFormat, assignFrameRange, frameSegments, framingAt, fillRect, verticalSize, normalizeSources } = createRequire(import.meta.url)('../test-results/reframe.cjs');
const range = (id, start, end, mode) => ({ id, start, end, mode, center: { x: .5, y: .5 } });
test('A new framing interval replaces only its own time and preserves both sides', () => {
  const edit = { ...defaultFormat(), output: 'vertical', ranges: [range('old', 2, 8, 'follow')] };
  const result = assignFrameRange(edit, range('new', 4, 6, 'fixed'));
  assert.deepEqual(result.ranges.map(r => [r.start,r.end,r.mode]), [[2,4,'follow'],[4,6,'fixed'],[6,8,'follow']]);
  assert.equal(new Set(result.ranges.map(r => r.id)).size, 3);
  assert.equal(edit.ranges.length, 1);
  assert.deepEqual(frameSegments(result, 10).map(r => [r.start,r.end,r.mode]), [[0,2,'fit'],[2,4,'follow'],[4,6,'fixed'],[6,8,'follow'],[8,10,'fit']]);
});
test('Resizing an existing interval removes its previous extent and preserves unrelated intervals', () => {
  const edit = { ...defaultFormat(), ranges: [range('one',2,8,'fixed'),range('two',9,10,'follow')] };
  assert.deepEqual(assignFrameRange(edit,range('one',3,6,'fixed'),'one').ranges.map(r=>[r.start,r.end]), [[3,6],[9,10]]);
});
test('The persistence boundary rejects malformed, overlapping, excessive or out-of-bounds edits', () => {
  for(const value of [{output:'bad'}, {...defaultFormat(),cameraShare:31}, {...defaultFormat(),ranges:[range('x',-1,2,'fixed')]}, {...defaultFormat(),ranges:[range('a',1,4,'fixed'),range('b',2,5,'fit')]}, {...defaultFormat(),ranges:[{...range('x',1,2,'fixed'),center:{x:Infinity,y:0}}]}]) assert.throws(()=>normalizeFormat(value,10));
  assert.deepEqual(normalizeFormat(undefined,10),defaultFormat());
  const previous={...defaultFormat(),cameraShare:35,ranges:[range('kept',1,3,'follow')]};
  assert.deepEqual(normalizeFormat(previous,10),{...previous,cameraShare:50});
  assert.equal(normalizeFormat({...defaultFormat(),output:'original',ranges:[range('x',1,2,'follow')]},10).ranges.length,1);
});
test('Follow reaches both source edges; fixed holds its center; fit returns outside an interval', () => {
  const points=[{time:0,x:0,y:0},{time:10,x:1,y:1}];
  const edit={...defaultFormat(),base:'follow',ranges:[range('fixed',4,6,'fixed')]};
  assert.equal(framingAt(edit,points,0,10).x,0);
  assert.equal(framingAt(edit,points,10,10).x,1);
  assert.equal(framingAt(edit,points,5,10).x,.5);
  const fit={...defaultFormat(),ranges:[range('f',2,4,'follow')]};
  assert.equal(framingAt(fit,points,5,10).fit,1);
  const rect=fillRect(1920,1080,1080,1344,{x:1,y:1});
  assert.ok(Math.abs(rect.x+rect.width-1920)<.001);
  assert.ok(Math.abs(rect.y+rect.height-1080)<.001);
  assert.ok(Math.abs(rect.width/rect.height-1080/1344)<.001);
  assert.deepEqual(verticalSize(1080,30),{width:1080,height:1920,cameraHeight:576,screenHeight:1344});
});
test('Framing transitions use the correct interval, including the first and last instants',()=>{
  assert.deepEqual(framingAt(defaultFormat(),[],0,6),{x:.5,y:.5,fit:1});
  const edit={...defaultFormat(),ranges:[{...range('focus',2,4,'follow'),center:{x:.1,y:.1}},{...range('fixed',4,6,'fixed'),center:{x:.15,y:.25}}]};
  const points=[{time:0,x:0,y:0},{time:6,x:1,y:1}];
  assert.deepEqual(framingAt(edit,points,0,6),{x:.5,y:.5,fit:1});
  const mid=framingAt(edit,points,2.175,6);assert.ok(Math.abs(mid.fit-.5)<.00001);assert.ok(Math.abs(mid.x-(.5+2.175/6)/2)<.00001);
  const fixed=framingAt(edit,points,5,6);assert.equal(fixed.x,.15);assert.equal(fixed.y,.25);assert.equal(fixed.fit,0);
  assert.deepEqual(framingAt(edit,points,6,6),{x:.15,y:.25,fit:0});
});
test('Independent source metadata validates dimensions, crops and ordered cursor times',()=>{
  const meta={version:1,duration:4,screen:{width:1920,height:1080},camera:{width:1280,height:720},crop:{x:0,y:0,width:1,height:1},mirror:true,cursor:[{time:0,x:0,y:1},{time:4,x:1,y:0}]};
  assert.equal(normalizeSources(meta,4).cursor.length,2);
  for(const patch of [{screen:{width:0,height:1080}},{crop:{x:.5,y:0,width:1,height:1}},{cursor:[{time:2,x:0,y:0},{time:1,x:1,y:1}]},{cursor:[{time:0,x:Infinity,y:0}]},{cursor:[{time:5,x:0,y:0}]}])assert.throws(()=>normalizeSources({...meta,...patch},4));
});
