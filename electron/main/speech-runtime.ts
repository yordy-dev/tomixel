import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {speechModels} from '../../shared/speech-assets';

export async function validSpeechAsset(file:string,asset:typeof speechModels[number]){
  try{if((await fs.stat(file)).size!==asset.size)return false;const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest('hex')===asset.sha256;}catch{return false;}
}
export async function speechModelsReady(folder:string,signal:AbortSignal,progress:(percent:number)=>void){
  await fs.mkdir(folder,{recursive:true});const total=speechModels.reduce((sum,m)=>sum+m.size,0);let complete=0;
  for(const asset of speechModels){
    signal.throwIfAborted();const destination=path.join(folder,asset.name);
    if(await validSpeechAsset(destination,asset)){complete+=asset.size;progress(complete/total*100);continue;}
    const disk=await fs.statfs(folder);if(disk.bavail*disk.bsize<asset.size+64*1024*1024)throw new Error('No hay espacio suficiente para descargar el modelo de subtítulos.');
    const partial=destination+'.partial',file=await fs.open(partial,'w');let bytes=0;const hash=createHash('sha256');
    try{
      const response=await fetch(asset.url,{signal,headers:{'User-Agent':'Tomixel-local-subtitles'}});if(!response.ok||!response.body)throw new Error('No se pudo descargar el modelo. Comprueba tu conexión y reintenta.');
      for await(const chunk of response.body){signal.throwIfAborted();bytes+=chunk.length;if(bytes>asset.size)throw new Error('El modelo descargado no es válido.');hash.update(chunk);await file.writeFile(chunk);progress((complete+bytes)/total*100);}
      if(bytes!==asset.size||hash.digest('hex')!==asset.sha256)throw new Error('El modelo no coincide con su checksum. Reintenta la descarga.');
      await file.close();await fs.rename(partial,destination);complete+=bytes;
    }catch(error){await file.close().catch(()=>{});await fs.rm(partial,{force:true}).catch(()=>{});if(error instanceof TypeError&&!signal.aborted)throw new Error('No se pudo descargar el modelo. Revisa tu conexión y pulsa Reintentar.');throw error;}
  }
  return {model:path.join(folder,speechModels[0].name),vad:path.join(folder,speechModels[1].name)};
}
export function runSpeechProcess(executable:string,args:string[],signal:AbortSignal,progress?:(percent:number)=>void,cwd?:string){
  signal.throwIfAborted();return new Promise<string>((resolve,reject)=>{
    const child=spawn(executable,args,{windowsHide:true,stdio:['ignore','ignore','pipe'],cwd});let stderr='';
    const abort=()=>child.kill();signal.addEventListener('abort',abort,{once:true});
    child.stderr.on('data',chunk=>{const text=chunk.toString();stderr=(stderr+text).slice(-12000);for(const match of text.matchAll(/progress\s*=\s*(\d+)%/g))progress?.(Math.min(100,Number(match[1])));});
    child.once('error',error=>{signal.removeEventListener('abort',abort);reject(error);});
    child.once('close',code=>{signal.removeEventListener('abort',abort);if(signal.aborted)reject(new Error('Procesamiento interrumpido.'));else if(code!==0)reject(new Error(`No se pudo procesar la voz. ${stderr.split(/\r?\n/).filter(Boolean).slice(-2).join(' ')}`));else resolve(stderr);});
  });
}
