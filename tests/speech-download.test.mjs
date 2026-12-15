import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
await build({entryPoints:['electron/main/speech-runtime.ts'],bundle:true,platform:'node',format:'cjs',outfile:'test-results/speech-runtime-unit.cjs'});
const {speechModelsReady}=createRequire(import.meta.url)('../test-results/speech-runtime-unit.cjs');
test('Wrong model bytes never become an installed model and partial downloads are removed',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'tomixel-model-test-')),previous=globalThis.fetch;
 globalThis.fetch=async()=>({ok:true,body:(async function*(){yield new Uint8Array([1,2,3]);})()});
 try{await assert.rejects(speechModelsReady(folder,new AbortController().signal,()=>{}),/checksum/);assert.deepEqual(await fs.readdir(folder),[]);}finally{globalThis.fetch=previous;await fs.rm(folder,{recursive:true,force:true});}
});
test('Canceling model preparation does not leave a partial model or a successful result',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'tomixel-model-cancel-')),previous=globalThis.fetch,controller=new AbortController();
 globalThis.fetch=async()=>({ok:true,body:(async function*(){yield new Uint8Array([1,2]);controller.abort();yield new Uint8Array([3]);})()});
 try{await assert.rejects(speechModelsReady(folder,controller.signal,()=>{}));assert.deepEqual(await fs.readdir(folder),[]);}finally{globalThis.fetch=previous;await fs.rm(folder,{recursive:true,force:true});}
});
