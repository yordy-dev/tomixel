import fs from 'node:fs/promises';
import path from 'node:path';
import ffmpegStatic from 'ffmpeg-static';
import {whisperCues,type CaptionState,type CaptionDocument,type CaptionCue} from '../../shared/captions';
import {speechModelsReady,runSpeechProcess} from './speech-runtime';
import type {RecordingStore} from './storage';

interface CaptionJob {id:string;controller:AbortController;done:Promise<void>}
interface Runtime {models:typeof speechModelsReady;run:typeof runSpeechProcess}
type Progress=(phase:CaptionState['phase'],message:string,percent?:number)=>void;
const failure=(state:CaptionState,signal:AbortSignal,error:unknown):CaptionState=>({...state,phase:signal.aborted?'paused':'error',percent:undefined,message:signal.aborted?'Procesamiento detenido. Se puede reintentar al revisar la toma.':error instanceof Error?error.message:'No se pudieron generar los subtítulos.'});
export class CaptionJobs {
  private active:CaptionJob|null=null;private states=new Map<string,CaptionState>();private blocked=false;
  private requests:Promise<unknown>=Promise.resolve();private epoch=0;private canceled=new Map<string,number>();
  constructor(private store:()=>RecordingStore,private engine:string,private cache:string,private notify:(state:CaptionState)=>void,private runtime:Runtime={models:speechModelsReady,run:runSpeechProcess}){}
  private recording(id:string){const r=this.store().list().find(r=>r.id===id);if(!r)throw new Error('Grabación no encontrada.');return r;}
  private publish(state:CaptionState){this.states.set(state.id,state);this.notify(state);return state;}
  async state(id:string):Promise<CaptionState>{
    const live=this.states.get(id);if(this.active?.id===id&&live)return live;const r=this.recording(id),document=await this.store().captions.read(id,r.duration),source=document?.source||(await this.store().captions.voice(id)?'microphone':'mixed');
    if(document)return {id,phase:document.cues.length?'ready':'empty',message:document.cues.length?'Subtítulos listos':'No se detectó voz.',document,source};
    return this.states.get(id)||{id,phase:'idle',message:'',document:null,source};
  }
  ensure(id:string){
    const epoch=this.epoch,stamp=this.canceled.get(id)||0,valid=()=>this.epoch===epoch&&(this.canceled.get(id)||0)===stamp;
    const result=this.requests.catch(()=>{}).then(()=>this.start(id,valid));this.requests=result;return result;
  }
  private async start(id:string,valid:()=>boolean,force=false):Promise<CaptionState>{
    let state:CaptionState;try{state=await this.state(id);}catch(error){this.recording(id);return this.publish({id,phase:'error',message:error instanceof Error?error.message:'No se pudieron leer los subtítulos.',document:null,source:'mixed'});}
    if(!valid()||state.document&&!force||this.active?.id===id)return state;
    if(this.blocked)return this.publish({...state,phase:'paused',message:'Se generarán al volver a revisar la toma.'});
    if(this.active){this.active.controller.abort();await this.active.done;}
    if(!valid()||this.blocked)return state;
    const job:CaptionJob={id,controller:new AbortController(),done:Promise.resolve()};this.active=job;
    state=this.publish({...state,phase:'downloading',message:'Preparando modelo local…',percent:0});job.done=this.generate(job,state).finally(()=>{if(this.active===job)this.active=null;});void job.done.catch(()=>{});return state;
  }
  async retry(id:string){const r=this.recording(id);await this.cancel(id);await this.store().captions.retry(id,r.duration);const epoch=this.epoch,stamp=this.canceled.get(id)||0;const result=this.requests.catch(()=>{}).then(()=>this.start(id,()=>this.epoch===epoch&&(this.canceled.get(id)||0)===stamp,true));this.requests=result;return result;}
  async cancel(id:string){this.canceled.set(id,(this.canceled.get(id)||0)+1);const job=this.active;if(job?.id===id){job.controller.abort();await job.done;}this.states.delete(id);}
  setRecording(active:boolean){this.blocked=active;if(active&&this.active)this.active.controller.abort();}
  async close(){this.epoch++;this.active?.controller.abort();await this.requests.catch(()=>{});await this.active?.done;this.states.clear();}
  async saved(id:string,document:CaptionDocument){if(this.active?.id===id)await this.cancel(id);return this.publish({id,phase:document.cues.length?'ready':'empty',message:document.cues.length?'Cambios guardados':'No se detectó voz.',document,source:document.source});}
  private progress(initial:CaptionState,signal:AbortSignal):Progress {
    let state:CaptionState={...initial,document:null};let last=-1;return (phase,message,percent)=>{if(signal.aborted)return;if(percent!==undefined){percent=Math.floor(percent);if(percent===last&&phase===state.phase)return;last=percent;}state=this.publish({...state,phase,message,percent});};
  }
  private ffmpeg(args:string[],signal:AbortSignal){return this.runtime.run(ffmpegStatic!.replace('app.asar','app.asar.unpacked'),args,signal);}
  private async input(id:string,signal:AbortSignal){
    const recording=this.recording(id),voice=await this.store().captions.voice(id),input=voice||this.store().getPath(id),source=voice?'microphone' as const:'mixed' as const;
    const available=await this.ffmpeg(['-hide_banner','-i',input,'-map','0:a:0','-t','0.05','-f','null','-'],signal).catch(error=>{if(signal.aborted)throw error;return String(error);});
    if(!/Audio:/.test(available))throw new Error('Esta grabación no contiene audio para subtitular.');return {recording,input,source};
  }
  private async chunk(input:string,workspace:string,models:{model:string;vad:string},offset:number,length:number,duration:number,signal:AbortSignal,progress:Progress){
    const wav=path.join(workspace,'voice.wav'),output=path.join(workspace,'text');progress('transcribing','Generando subtítulos…',offset/duration*100);
    await this.ffmpeg(['-hide_banner','-loglevel','error','-y','-ss',String(offset),'-i',input,'-t',String(length),'-vn','-ar','16000','-ac','1','-c:a','pcm_s16le',wav],signal);
    const silence=await this.ffmpeg(['-hide_banner','-i',wav,'-af','volumedetect','-vn','-f','null','-'],signal),level=Number(/max_volume:\s*(-?[\d.]+)/.exec(silence)?.[1]??'-100');if(level<-65)return [];
    // Keep the original waveform clock: the CLI's VAD JSON token clock omits silences.
    const detection=await this.runtime.run(path.join(path.dirname(this.engine),'whisper-vad-speech-segments.exe'),['-vm',models.vad,'-f',wav,'-t','2'],signal);
    if(/Final speech segments after filtering:\s*0\b/.test(detection))return [];
    if(!/VAD segment \d+:/.test(detection))throw new Error('No se pudo comprobar la voz. Reintenta los subtítulos.');
    await this.runtime.run(this.engine,['-m',models.model,'-f',wav,'-l','es','-t','2','-p','1','-ng','-nfa','-dtw','large.v3.turbo','-ojf','-of',output,'-pp','-ml','78','-sow','-sns','--prompt','Tomixel.'],signal,p=>progress('transcribing','Generando subtítulos…',(offset+length*p/100)/duration*100));
    return whisperCues(JSON.parse(await fs.readFile(output+'.json','utf8')),offset,Math.min(duration,offset+length));
  }
  private async generate(job:CaptionJob,initial:CaptionState){
    const {id}=job,signal=job.controller.signal;let workspace:string|undefined,state=initial;const progress=this.progress(initial,signal);
    try{
      const {recording,input,source}=await this.input(id,signal);state={...state,source};
      const models=await this.runtime.models(this.cache,signal,p=>progress('downloading','Descargando modelo local…',p));signal.throwIfAborted();
      const folder=this.store().captions.folder(id);await fs.mkdir(folder,{recursive:true});workspace=await fs.mkdtemp(path.join(folder,'work-'));
      const all:CaptionCue[]=[];for(let offset=0;offset<recording.duration;offset+=300){all.push(...await this.chunk(input,workspace,models,offset,Math.min(300,recording.duration-offset),recording.duration,signal,progress));if(all.length>100000)throw new Error('La transcripción contiene demasiados fragmentos.');}
      signal.throwIfAborted();this.recording(id);const document=await this.store().captions.save(id,{version:1,revision:initial.document?.revision||1,source,language:'es',cues:all},recording.duration,!initial.document);
      this.publish({id,phase:document.cues.length?'ready':'empty',message:document.cues.length?'Subtítulos listos':'No se detectó voz.',percent:100,document,source});
    }catch(error){if(initial.document){let document=initial.document;try{document=await this.store().captions.read(id,this.recording(id).duration)||document;}catch{}state={...state,document};}this.publish(failure(state,signal,error));}
    finally{if(workspace)await fs.rm(workspace,{recursive:true,force:true}).catch(()=>{});}
  }
}
