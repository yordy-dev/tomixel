import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
await build({stdin:{contents:"export {CaptionJobs} from './electron/main/caption-jobs';export {RecordingStore} from './electron/main/storage';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',external:['electron','ffmpeg-static'],outfile:'test-results/caption-jobs-unit.cjs'});
const {CaptionJobs,RecordingStore}=createRequire(import.meta.url)('../test-results/caption-jobs-unit.cjs');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function fixture(){const root=await fs.mkdtemp(path.join(os.tmpdir(),'tomixel-jobs-')),store=new RecordingStore(root);await store.init();const ids=[];for(let i=0;i<3;i++){const id=await store.begin();await store.append(id,new Uint8Array([1,2,3]).buffer);await store.finish(id,4);ids.push(id);}return {root,store,ids};}
function runtime(options={}){
 const counter={runs:0,active:0,peak:0,downloads:0};
 const api={models:async(_folder,signal,progress)=>{counter.downloads++;await delay(15);signal.throwIfAborted();progress(100);if(options.downloadError)throw new Error('Descarga de prueba interrumpida');return {model:'model',vad:'vad'};},run:async(exe,args,signal)=>{
  signal.throwIfAborted();if(args.includes('-map'))return options.noAudio?'no audio':'Audio: opus';if(args.includes('volumedetect'))return `max_volume: ${options.silent?-91:-18} dB`;if(exe.endsWith('whisper-vad-speech-segments.exe'))return 'VAD segment 0: start = 1.00, end = 3.00';if(exe!=='test-engine')return '';
  counter.runs++;counter.active++;counter.peak=Math.max(counter.peak,counter.active);
  try{await delay(options.wait||80);signal.throwIfAborted();await fs.writeFile(args[args.indexOf('-of')+1]+'.json',JSON.stringify({transcription:[{offsets:{from:1000,to:3000},text:' Una prueba de voz.'}]}));return '';}
  finally{counter.active--;}
 }};return {api,counter};
}
async function settle(jobs,id){const deadline=Date.now()+15000;while(Date.now()<deadline){const state=await jobs.state(id);if(['ready','empty','error','paused'].includes(state.phase))return state;await delay(20);}throw new Error('Job did not finish: '+JSON.stringify(await jobs.state(id))); }
test('Concurrent subtitle requests share one result and edited cached text is never re-recognized',async()=>{
 const f=await fixture(),r=runtime(),jobs=new CaptionJobs(()=>f.store,'test-engine',f.root,()=>{},r.api);
 try{await Promise.all([jobs.ensure(f.ids[0]),jobs.ensure(f.ids[0]),jobs.ensure(f.ids[0])]);const state=await settle(jobs,f.ids[0]);assert.equal(state.phase,'ready');assert.equal(r.counter.runs,1);const edited=await f.store.captions.save(f.ids[0],{...state.document,cues:[{...state.document.cues[0],text:'Corregido.'}]},4);await jobs.saved(f.ids[0],edited);assert.equal((await jobs.ensure(f.ids[0])).document.cues[0].text,'Corregido.');assert.equal(r.counter.runs,1);}
 finally{await jobs.close();await f.store.closeHandles();await fs.rm(f.root,{recursive:true,force:true});}
});
test('Rapid changes between recordings never run two recognizers at once',async()=>{
 const f=await fixture(),r=runtime({wait:120}),jobs=new CaptionJobs(()=>f.store,'test-engine',f.root,()=>{},r.api);
 try{await jobs.ensure(f.ids[0]);await delay(35);await Promise.all([jobs.ensure(f.ids[1]),jobs.ensure(f.ids[2])]);await settle(jobs,f.ids[2]);assert.equal(r.counter.peak,1);assert.equal((await jobs.state(f.ids[2])).phase,'ready');}
 finally{await jobs.close();await f.store.closeHandles();await fs.rm(f.root,{recursive:true,force:true});}
});
test('Starting a recording cancels inference without saving partial captions and can resume later',async()=>{
 const f=await fixture(),r=runtime({wait:150}),jobs=new CaptionJobs(()=>f.store,'test-engine',f.root,()=>{},r.api);
 try{await jobs.ensure(f.ids[0]);await delay(40);jobs.setRecording(true);assert.equal((await settle(jobs,f.ids[0])).phase,'paused');assert.equal(await f.store.captions.read(f.ids[0],4),null);assert.equal((await jobs.ensure(f.ids[1])).phase,'paused');jobs.setRecording(false);await jobs.ensure(f.ids[0]);assert.equal((await settle(jobs,f.ids[0])).phase,'ready');}
 finally{await jobs.close();await f.store.closeHandles();await fs.rm(f.root,{recursive:true,force:true});}
});
test('Silence, missing audio and download failure leave the original intact and clean temporary work',async()=>{
 for(const options of [{silent:true},{noAudio:true},{downloadError:true}]){const f=await fixture(),r=runtime(options),jobs=new CaptionJobs(()=>f.store,'test-engine',f.root,()=>{},r.api);
  try{await jobs.ensure(f.ids[0]);const state=await settle(jobs,f.ids[0]);assert.equal(state.phase,options.silent?'empty':'error');assert.equal(r.counter.runs,0);assert.ok((await fs.stat(f.store.getPath(f.ids[0]))).size);await jobs.close();const files=await fs.readdir(f.store.captions.folder(f.ids[0])).catch(()=>[]);assert.ok(!files.some(name=>name.startsWith('work-')));}
  finally{await jobs.close();await f.store.closeHandles();await fs.rm(f.root,{recursive:true,force:true});}
 }
});
test('Explicit re-recognition replaces cached automatic text, while failures preserve the previous subtitles',async()=>{
 const f=await fixture(),options={},r=runtime(options),events=[],jobs=new CaptionJobs(()=>f.store,'test-engine',f.root,s=>events.push(s),r.api);
 try{await jobs.ensure(f.ids[0]);await settle(jobs,f.ids[0]);const first=await f.store.captions.read(f.ids[0],4);await jobs.retry(f.ids[0]);await settle(jobs,f.ids[0]);const second=await f.store.captions.read(f.ids[0],4);assert.equal(second.revision,first.revision+1);assert.equal(r.counter.runs,2);options.downloadError=true;await jobs.retry(f.ids[0]);await delay(150);assert.deepEqual(await f.store.captions.read(f.ids[0],4),second);assert.ok(events.some(e=>e.phase==='error'));}
 finally{await jobs.close();await f.store.closeHandles();await fs.rm(f.root,{recursive:true,force:true});}
});
