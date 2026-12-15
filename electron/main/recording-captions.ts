import fs from 'node:fs/promises';
import path from 'node:path';
import {atomicJSON} from './settings';
import {normalizeCaptions,type CaptionDocument} from '../../shared/captions';

/** Sidecars belong to a take, never to the main audio/video writer. */
export class RecordingCaptions {
  private handles=new Map<string,fs.FileHandle>();
  private writes:Promise<unknown>=Promise.resolve();
  constructor(private root:string){}
  folder(id:string){if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw new Error('Grabación inválida.');return path.join(this.root,'.captions',id);}
  async appendVoice(id:string,input:unknown){
    if(!(input instanceof ArrayBuffer)||!input.byteLength||input.byteLength>4*1024*1024)throw new Error('Fragmento de voz inválido.');
    let file=this.handles.get(id);if(!file){await fs.mkdir(this.folder(id),{recursive:true});file=await fs.open(path.join(this.folder(id),'microphone.webm'),'wx');this.handles.set(id,file);}
    await file.writeFile(Buffer.from(input));
  }
  async finishVoice(id:string){const file=this.handles.get(id);if(!file)return false;await file.sync();const size=(await file.stat()).size;await file.close();this.handles.delete(id);if(!size)return false;await atomicJSON(path.join(this.folder(id),'voice.json'),{version:1,size});return true;}
  async abortVoice(id:string){const file=this.handles.get(id);if(file){await file.close().catch(()=>{});this.handles.delete(id);}await Promise.all(['microphone.webm','voice.json'].map(name=>fs.rm(path.join(this.folder(id),name),{force:true})));}
  async voice(id:string){
    try{const meta=JSON.parse(await fs.readFile(path.join(this.folder(id),'voice.json'),'utf8')),file=path.join(this.folder(id),'microphone.webm');return meta.version===1&&meta.size>0&&(await fs.stat(file)).size===meta.size?file:null;}catch{return null;}
  }
  async read(id:string,duration:number):Promise<CaptionDocument|null>{
    let text:string;try{text=await fs.readFile(path.join(this.folder(id),'captions.json'),'utf8');}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return null;throw error;}
    if(text.length>24*1024*1024)throw new Error('Los subtítulos exceden el tamaño admitido.');return normalizeCaptions(JSON.parse(text),duration);
  }
  save(id:string,input:unknown,duration:number,generated=false){
    const work=this.writes.catch(()=>{}).then(async()=>{
      const next=normalizeCaptions(input,duration),previous=await this.read(id,duration);
      if(generated&&previous)return previous;
      if(!generated&&(!previous||next.revision!==previous.revision))throw new Error('Los subtítulos cambiaron. Vuelve a abrir el editor.');
      const document={...next,revision:previous?previous.revision+1:1};await fs.mkdir(this.folder(id),{recursive:true});await atomicJSON(path.join(this.folder(id),'captions.json'),document);return document;
    });this.writes=work;return work;
  }
  async bytes(id:string){try{return (await Promise.all((await fs.readdir(this.folder(id))).map(name=>fs.stat(path.join(this.folder(id),name)).then(s=>s.isFile()?s.size:0)))).reduce((a,b)=>a+b,0);}catch{return 0;}}
  async remove(id:string){await this.writes.catch(()=>{});const file=this.handles.get(id);if(file){await file.close().catch(()=>{});this.handles.delete(id);}await fs.rm(this.folder(id),{recursive:true,force:true});}
  async prune(valid:Set<string>){
    const root=path.join(this.root,'.captions');for(const id of await fs.readdir(root).catch(()=>[])){
      if(!/^[a-f0-9-]{36}$/.test(id))continue;if(!valid.has(id)){await this.remove(id);continue;}
      const folder=path.resolve(this.folder(id));for(const entry of await fs.readdir(folder,{withFileTypes:true})){const file=path.resolve(folder,entry.name);if(entry.isDirectory()&&entry.name.startsWith('work-')&&file.startsWith(folder+path.sep))await fs.rm(file,{recursive:true,force:true}).catch(()=>{});}
      if(!await this.voice(id))await this.abortVoice(id);
    }
  }
  async retry(id:string,duration:number){
    try{const doc=await this.read(id,duration);if(doc&&!doc.cues.length)await fs.rm(path.join(this.folder(id),'captions.json'),{force:true});}
    catch{const file=path.join(this.folder(id),'captions.json');await fs.rename(file,file+`.${Date.now()}.backup`);}
  }
  async close(){await this.writes.catch(()=>{});for(const file of this.handles.values())await file.close().catch(()=>{});this.handles.clear();}
}
