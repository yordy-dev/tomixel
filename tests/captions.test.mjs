import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {randomUUID} from 'node:crypto';
const require=createRequire(import.meta.url);
for(const [entry,name]of [['shared/captions.ts','captions-model'],['electron/main/recording-captions.ts','captions-store'],['electron/main/caption-export.ts','captions-export']])await build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',external:['electron'],outfile:`test-results/${name}.cjs`});
const model=require('../test-results/captions-model.cjs'),{RecordingCaptions}=require('../test-results/captions-store.cjs'),{subtitleASS}=require('../test-results/captions-export.cjs');
const format=position=>({output:'horizontal',cameraShare:30,base:'fit',ranges:[],horizontal:{design:'presentacion',position,background:{preset:'custom',colors:['#fffafa','#f4f5f6'],angle:130},title:'Conservado'}});
const doc=()=>({version:1,revision:1,source:'microphone',language:'es',cues:[{id:'c1',start:1,end:4,text:'Una función y su gráfica.'},{id:'c2',start:5,end:7,text:'El título se conserva.'}]});
test('Caption domain rejects corrupt, overlapping, duplicate and out-of-range input',()=>{
 assert.deepEqual(model.normalizeCaptions(doc(),8),doc());
 for(const patch of [{revision:0},{source:'other'},{cues:[{id:'c1',start:NaN,end:4,text:'x'}]},{cues:[...doc().cues,{id:'c2',start:7,end:8,text:'x'}]},{cues:[doc().cues[0],{id:'c3',start:3,end:6,text:'x'}]},{cues:[{id:'c1',start:0,end:9,text:'x'}]}])assert.throws(()=>model.normalizeCaptions({...doc(),...patch},8));
 assert.equal(model.captionAt(doc().cues,0),undefined);assert.equal(model.captionAt(doc().cues,1).id,'c1');assert.equal(model.captionAt(doc().cues,4),undefined);
});
test('Whisper offsets retain initial silence, gaps and chunk offsets without translation',()=>{
 const cues=model.whisperCues({transcription:[{offsets:{from:1500,to:2900},text:'  Hola, mundo. '},{offsets:{from:3400,to:5000},text:'[Música]'}]},300,310);
 assert.equal(cues.length,1);assert.deepEqual([cues[0].start,cues[0].end,cues[0].text],[301.5,302.9,'Hola, mundo.']);assert.throws(()=>model.whisperCues({transcription:[{text:'missing time'}]},0,4));
});
test('Caption pages never exceed two lines or the measured width, preserving all words',()=>{
 const text='Este texto contiene palabras largas para ocupar varias páginas sin reducir el tamaño de la fuente.';
 const pages=model.wrapCaption(text,t=>t.length*20,300);assert.ok(pages.length>1);assert.ok(pages.every(p=>p.length<=2&&p.every(line=>line.length*20<=300)));assert.equal(pages.flat().join(' ').replace(/ /g,''),text.replace(/ /g,''));
 const times=model.timedCaptionPages({id:'c1',start:2,end:10,text},pages);assert.equal(times[0].start,2);assert.equal(times.at(-1).end,10);for(let i=1;i<times.length;i++)assert.equal(times[i].start,times[i-1].end);
});
test('Subtitle area mirrors beside the camera and scales independently from approved geometry',()=>{
 for(const width of [960,1920,3840]){const left=model.captionZone(format('bottom-left'),width),right=model.captionZone(format('bottom-right'),width);assert.equal(left.fontSize,width*44/1920);assert.ok(left.x>width*.22);assert.ok(right.x+right.width<width*.78);assert.equal(left.width,right.width);assert.ok(left.y+left.height<width*9/16);}
 assert.equal(model.captionsEnabled(format('bottom-left')),true);assert.equal(model.captionsEnabled({...format('bottom-left'),captionsEnabled:false}),false);assert.equal(model.captionsEnabled({...format('bottom-left'),output:'vertical'}),false);
});
test('ASS export uses validated original timing, two positioned lines and guards stale edits',()=>{
 const d=doc(),plan={revision:1,entries:d.cues.map(c=>({id:c.id,pages:[[c.text]]}))},ass=subtitleASS(format('bottom-left'),1920,d,plan);
 assert.match(ass,/PlayResX: 1920/);assert.match(ass,/0:00:01.00,0:00:01.43/);assert.match(ass,/\\alpha&HFF&/);assert.match(ass,/Una función y su gráfica/);
 assert.throws(()=>subtitleASS(format('bottom-left'),1920,d,{...plan,revision:2}));assert.throws(()=>subtitleASS(format('bottom-left'),1920,d,{...plan,entries:plan.entries.slice(1)}));
});
test('Mic-only sidecars and caption corrections survive reopening and are removed with the take',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'tomixel-caption-test-')),id=randomUUID();
 try{const store=new RecordingCaptions(root);await store.appendVoice(id,new Uint8Array([1,2,3]).buffer);assert.equal(await store.voice(id),null);await store.finishVoice(id);assert.ok(await store.voice(id));
  const first=await store.save(id,doc(),8,true),saved=await store.save(id,{...first,cues:[{...first.cues[0],text:'Texto corregido.'}]},8);assert.equal(saved.revision,2);
  await assert.rejects(store.save(id,first,8));const reopened=new RecordingCaptions(root);assert.equal((await reopened.read(id,8)).cues[0].text,'Texto corregido.');assert.equal((await reopened.save(id,doc(),8,true)).revision,2);
  await reopened.remove(id);assert.equal(await reopened.read(id,8),null);assert.equal(await reopened.voice(id),null);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('Automatic contrast respects a custom background with zero opacity',()=>{const base=format('bottom-left'),transparent={...base,captionStyle:{preset:'custom',background:true,backgroundColor:'#000000',opacity:0}};assert.equal(model.captionColor(transparent),model.captionColor(base));assert.equal(model.captionColor({...transparent,captionStyle:{...transparent.captionStyle,opacity:1}}),'#ffffff');});
