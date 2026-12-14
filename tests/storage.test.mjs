import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
await fs.mkdir('test-results', { recursive: true });
await build({ stdin: { contents: 'export { RecordingStore, validTitle } from "./electron/main/storage"; export { validateSettings } from "./electron/main/settings"; export { defaults, shortcutCommands } from "./shared/types"; export { reserveDuration } from "./electron/main/webm"; export { normalizeCuts, keptSegments } from "./electron/main/cuts"; export { mergeCuts, skipRemovedTime } from "./src/services/editor"; export { masterSize, deliverySize, sharpZoomLimit, recordingBitrate } from "./src/services/media-quality";', resolveDir: process.cwd() }, outfile: 'test-results/storage-unit.cjs', bundle: true, platform: 'node', format: 'cjs', external: ['electron'] });
const { RecordingStore, validTitle, validateSettings, defaults, shortcutCommands, reserveDuration, normalizeCuts, keptSegments, mergeCuts, skipRemovedTime, masterSize, deliverySize, sharpZoomLimit, recordingBitrate } = createRequire(import.meta.url)('../test-results/storage-unit.cjs');
test('Recording lifecycle: ordered chunks, restart, rename, save and delete', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'local-recorder-unit-'));
  const store = new RecordingStore(root); await store.init();
  const id = await store.begin(); await assert.rejects(store.begin());
  await store.append(id, Uint8Array.from([1, 2, 3]).buffer); await store.append(id, Uint8Array.from([4, 5, 6]).buffer);
  await assert.rejects(store.append('../escape', new ArrayBuffer(0)));
  const draft = await store.finish(id, 4.2); assert.equal(draft.size, 6);
  assert.deepEqual([...await fs.readFile(store.getPath(id))], [1, 2, 3, 4, 5, 6]);
  const restarted = new RecordingStore(root); await restarted.init(); assert.equal(restarted.list().length, 1);
  await restarted.saveEdits(id, [{ start: .5, end: 1.25 }]);
  await restarted.save(id, 'A real local file'); await restarted.rename(id, 'Renamed');
  const last = new RecordingStore(root); await last.init(); assert.equal(last.list()[0].title, 'Renamed'); assert.equal(last.list()[0].saved, true); assert.deepEqual(last.list()[0].cuts, [{ start: .5, end: 1.25 }]);
  const file = last.getPath(id);
  await last.remove(id); await assert.rejects(fs.stat(file)); assert.equal(last.list().length, 0);
});
test('IPC preference validation rejects invalid values and duplicate shortcuts', () => {
  assert.deepEqual(validateSettings(defaults), defaults);
  for (const patch of [{ micGain: Infinity }, { micGain: -1 }, { systemGain: Infinity }, { systemGain: -.1 }, { systemGain: 1.1 }, { screenFps: 240 }, { theme: 'invalid' }, { micEnabled: 'yes' }, { micId: 'a'.repeat(600) }, { shortcuts: { ...defaults.shortcuts, record: 'Ctrl+R', zoom150: 'Ctrl+R' } }, { shortcuts: { ...defaults.shortcuts, zoom150: 'A' } }, { cameraView: 'invalid' }, { cameraView: 'image', cameraImage: '' }, { cameraImage: 'https://example.com/remote.png' }, { cameraImage: 'data:image/svg+xml,<svg />' }, { cameraBackground: 'invalid' }, { cameraBackground: 'image', cameraBackgroundImage: '' }, { cameraBackgroundImage: 'https://example.com/remote.jpg' }, { cameraBrightness: 51 }, { cameraContrast: -51 }, { cameraTemperature: 0.5 }, { cameraSaturation: Infinity }, { fullscreenScale: 55 }, { fullscreenScale: 0 }]) assert.throws(() => validateSettings({ ...defaults, ...patch }));
  assert.equal(validateSettings({ ...defaults, shortcuts: { ...defaults.shortcuts, zoom150: 'Control+Shift+1', cameraSmall: '' } }).shortcuts.zoom150, 'Control+Shift+1');
  assert.throws(() => validTitle('')); assert.throws(() => validTitle('a\nnew line'));
});
test('Every saved shortcut name maps to the renderer command it must execute', () => {
  assert.deepEqual(Object.keys(shortcutCommands).sort(), Object.keys(defaults.shortcuts).sort());
  assert.deepEqual(shortcutCommands, {
    record: 'record', pause: 'pause', mic: 'mic', zoom150: 'zoom150', zoom200: 'zoom200',
    cameraSmall: 'camera-small', cameraMedium: 'camera-medium', cameraFullscreen: 'camera-fullscreen', cameraImage: 'camera-image'
  });
});
test('Native master, MP4 delivery and zoom detail limits remain independent', () => {
  assert.deepEqual(masterSize(3840, 2160), { width: 3840, height: 2160 });
  assert.deepEqual(deliverySize(3840, 2160, '1080p'), { width: 1920, height: 1080 });
  assert.deepEqual(deliverySize(3840, 2160, '1440p'), { width: 2560, height: 1440 });
  assert.equal(sharpZoomLimit(3840, 2160, 1920, 1080), 200);
  assert.equal(sharpZoomLimit(1920, 1080, 1920, 1080), 100);
  assert.ok(recordingBitrate(3840, 2160, 60, 'high') > recordingBitrate(1920, 1080, 30, 'high'));
  assert.ok(recordingBitrate(7680, 4320, 60, 'very-high') <= 80e6);
});
test('Multiple cut ranges merge safely and preserve the remaining segments', () => {
  const cuts = normalizeCuts([{ start: 5, end: 6 }, { start: 1, end: 2 }, { start: 1.8, end: 3 }], 10);
  assert.deepEqual(cuts, [{ start: 1, end: 3 }, { start: 5, end: 6 }]);
  assert.deepEqual(keptSegments(cuts, 10), [{ start: 0, end: 1 }, { start: 3, end: 5 }, { start: 6, end: 10 }]);
  assert.deepEqual(mergeCuts([{ start: 2, end: 3 }, { start: 1, end: 2.02 }]), [{ start: 1, end: 3 }]);
  assert.equal(skipRemovedTime(1.5, cuts), 3); assert.equal(skipRemovedTime(4, cuts), 4);
  assert.throws(() => normalizeCuts([{ start: -1, end: 2 }], 10));
  assert.throws(() => keptSegments([{ start: 0, end: 10 }], 10));
});
test('Orphan recording recovery and malicious index filename filtering', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'local-recorder-recovery-'));
  const store = new RecordingStore(root); await store.init(); const id = await store.begin(); await store.append(id, Uint8Array.from([1, 2]).buffer); await store.closeHandles();
  const recovered = new RecordingStore(root); await recovered.init(); assert.equal(recovered.list().length, 1); assert.equal(recovered.list()[0].saved, false);
  const bad = { ...recovered.list()[0], filename: '../outside.webm' }; await fs.writeFile(path.join(root, 'recordings.json'), JSON.stringify([bad]));
  const safe = new RecordingStore(root); await safe.init(); assert.ok(safe.list().every(r => !r.filename.includes('/')));
});
test('Corrupt library index is backed up and rebuilt from existing videos', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'local-recorder-corrupt-index-'));
  const store = new RecordingStore(root); await store.init(); const id = await store.begin(); await store.append(id, Uint8Array.from([1, 2, 3]).buffer); await store.finish(id, 1);
  await fs.writeFile(path.join(root, 'recordings.json'), '{broken json');
  const recovered = new RecordingStore(root); assert.equal(await recovered.init(), 1); assert.equal(recovered.list().length, 1); assert.equal(recovered.list()[0].recovered, true);
  assert.ok((await fs.readdir(root)).some(name => /^recordings\.json\.\d+\.backup$/.test(name)));
});
test('Recycle-bin failure restores both the file and its library entry', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'local-recorder-trash-'));
  const store = new RecordingStore(root); await store.init(); const id = await store.begin(); await store.append(id, Uint8Array.from([7, 8, 9]).buffer); await store.finish(id, 1);
  const original = store.getPath(id); await assert.rejects(store.trash(id, async () => { throw new Error('Recycle Bin unavailable'); }));
  assert.equal(store.list().length, 1); assert.deepEqual([...await fs.readFile(original)], [7, 8, 9]);
});
test('Explicitly discarding a temporary take deletes it without deleting saved drafts', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tomixel-discard-'));
  try {
    const store = new RecordingStore(root); await store.init();
    const take = async () => { const id = await store.begin(); await store.append(id, Uint8Array.from([1, 2, 3]).buffer); await store.finish(id, 1); return id; };
    const temporary = await take(), saved = await take(); await store.save(saved, 'Borrador');
    const original = store.getPath(temporary), draft = store.getPath(saved);
    await assert.rejects(store.discardTemporary(saved), /borrador/i);
    await store.discardTemporary(temporary);
    await assert.rejects(fs.stat(original)); assert.equal((await fs.stat(draft)).size, 3);
    const reopened = new RecordingStore(root); await reopened.init();
    assert.deepEqual(reopened.list().map(r => r.id), [saved]);
    assert.deepEqual(await fs.readdir(path.join(root, '.pending')), []);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
test('Interrupted deletion tombstone is restored and recovered on startup', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'local-recorder-tombstone-'));
  const store = new RecordingStore(root); await store.init(); const id = await store.begin(); await store.append(id, Uint8Array.from([4, 5, 6]).buffer); const recording = await store.finish(id, 1);
  const original = store.getPath(id); await fs.rename(original, `${original}.deleting`); await fs.writeFile(path.join(root, 'recordings.json'), '[]');
  const recovered = new RecordingStore(root); assert.equal(await recovered.init(), 1); assert.equal(recovered.list()[0].filename, recording.filename); assert.deepEqual([...await fs.readFile(original)], [4, 5, 6]);
});
test('WebM duration is inserted into real Chromium header, without buffering video', async () => {
  const header = Buffer.from('1a45dfa39f4286810142f7810142f2810442f381084282847765626d42878104428581021853806701ffffffffffffff1549a966992ad7b1830f42404d80864368726f6d655741864368726f6d651654ae6b80', 'hex');
  const patch = reserveDuration(header); assert.ok(patch); assert.equal(patch.buffer.length, header.length + 11); assert.equal(patch.scale, 1e6);
  assert.equal(reserveDuration(Buffer.from([1, 2, 3])), null);
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'local-recorder-webm-')); const store = new RecordingStore(root); await store.init();
  const id = await store.begin(); await store.append(id, Uint8Array.from(header).buffer); await store.finish(id, 12.5);
  const data = await fs.readFile(store.getPath(id)); assert.equal(data.readDoubleBE(patch.offset), 12500);
});

test('Vertical sources and framing edits survive saving and are removed with their take', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tomixel-sources-'));
  try {
    const store = new RecordingStore(root); await store.init();
    const id = await store.begin(); await store.append(id, Uint8Array.from([1,2,3]).buffer);
    assert.throws(() => store.appendSource('../escape','screen',new ArrayBuffer(1)));
    await assert.rejects(store.appendSource(id,'bad',new ArrayBuffer(1)));
    for (const kind of ['screen','camera']) await store.appendSource(id,kind,Uint8Array.from([4,5,6]).buffer);
    const meta={version:1,duration:2,cameraBubble:{size:'small',heightRatio:200/900},screen:{width:640,height:360},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,cursor:[{time:0,x:0,y:.5},{time:2,x:1,y:.5}]};
    await store.finishSources(id,meta,2); const take=await store.finish(id,2); assert.equal(take.hasSources,true); assert.equal(take.size,9);
    const format={output:'vertical',cameraShare:50,base:'fit',ranges:[{id:'one',start:.5,end:1,mode:'follow',center:{x:.5,y:.5}}]};
    await store.saveFormat(id,format); await store.save(id,'Vertical draft');
    const reopened=new RecordingStore(root); await reopened.init(); assert.deepEqual(reopened.list()[0].format,format); assert.equal((await reopened.sources.read(id)).cursor.length,2);assert.deepEqual((await reopened.sources.read(id)).cameraBubble,meta.cameraBubble);
    const sourceFolder=reopened.sources.folder(id); await reopened.remove(id); await assert.rejects(fs.stat(sourceFolder));
    const old=await reopened.begin(); await reopened.append(old,Uint8Array.from([1]).buffer); await reopened.finish(old,1); await assert.rejects(reopened.saveFormat(old,format)); assert.equal(reopened.list()[0].format,undefined);
  } finally { await fs.rm(root,{recursive:true,force:true}); }
});
test('Streaming muxer writes honor positions and reject invalid offsets',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'tomixel-source-offset-'));
  try{
    const store=new RecordingStore(root);await store.init();const id=await store.begin();
    await store.appendSource(id,'screen',Uint8Array.from([1,2,3]).buffer,0);
    await store.appendSource(id,'screen',Uint8Array.from([9]).buffer,1);
    await store.appendSource(id,'screen',Uint8Array.from([4]).buffer,3);
    assert.deepEqual([...await fs.readFile(store.sources.file(id,'screen'))],[1,9,3,4]);
    const header=Buffer.from('1a45dfa39f4286810142f7810142f2810442f381084282847765626d42878104428581021853806701ffffffffffffff1549a966992ad7b1830f42404d80864368726f6d655741864368726f6d651654ae6b80','hex');
    await store.appendSource(id,'camera',Uint8Array.from(header).buffer,0);assert.equal((await fs.stat(store.sources.file(id,'camera'))).size,header.length);
    for(const offset of [-1,Infinity,1.5])await assert.rejects(store.appendSource(id,'screen',Uint8Array.from([5]).buffer,offset));
    await store.abort(id);await assert.rejects(fs.stat(store.sources.folder(id)));
  }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('Rapid format and cut changes serialize index writes without losing the latest edit',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'tomixel-edit-writes-'));
  try{
    const store=new RecordingStore(root);await store.init();const id=await store.begin();await store.append(id,Uint8Array.from([1,2,3]).buffer);await store.finish(id,8);
    const jobs=[];for(let i=0;i<12;i++){
      jobs.push(store.saveFormat(id,{output:'original',cameraShare:i%2?40:50,base:i%2?'follow':'fit',ranges:[]}));
      jobs.push(store.saveEdits(id,[{start:1,end:2+i/20}]));
    }
    const outcomes=await Promise.allSettled(jobs);assert.equal(outcomes.filter(v=>v.status==='rejected').length,0);
    const reopened=new RecordingStore(root);await reopened.init();assert.equal(reopened.list()[0].format.cameraShare,40);assert.equal(reopened.list()[0].format.base,'follow');assert.deepEqual(reopened.list()[0].cuts,[{start:1,end:2.55}]);
  }finally{await fs.rm(root,{recursive:true,force:true});}
});
