import type {RecordedCameraBubble} from '../../shared/camera-size';
import type {CaptureArea,CursorState,Settings} from '../../shared/types';
import {unit,type ReframeSources} from '../../shared/reframe';
import {recordingBitrate} from './media-quality';
import type {SourceVideo} from './source-video';

/** Optional video-only sources. Audio and the horizontal composition remain in the primary recorder. */
export class ReframeCapture {
  private sources:SourceVideo[]=[];
  private failed=false;private id='';private interval=.1;
  private metadata:ReframeSources;
  constructor(private screen:MediaStream,private camera:MediaStream,settings:Settings,crop:CaptureArea|undefined,private cursorMapping:boolean,private warn:(text:string)=>void,private clock:()=>number) {
    const a=screen.getVideoTracks()[0].getSettings(),b=camera.getVideoTracks()[0].getSettings();
    this.metadata={version:1,duration:0,screen:{width:a.width||1920,height:a.height||1080},camera:{width:b.width||1280,height:b.height||720},crop:crop||{x:0,y:0,width:1,height:1},mirror:settings.mirrorPreview,cursor:[],container:'mp4'};
  }
  async prepare(fps:number,quality:Settings['quality']) {
    this.metadata.fps=fps;
    try {
      const {SourceVideo}=await import('./source-video');
      for(const [kind,stream] of [['screen',this.screen],['camera',this.camera]] as const){
        const source=new SourceVideo(stream.getVideoTracks()[0].clone(),kind,fps,this.clock,reason=>this.fail(reason));this.sources.push(source);
        const size=this.metadata[kind],bitrate=Math.min(kind==='camera'?8e6:24e6,recordingBitrate(size.width,size.height,fps,quality));
        await source.prepare(size.width,size.height,bitrate);
      }
    }catch(reason){this.fail(reason);}
  }
  async start(id:string,visible:boolean,cameraBubble?:RecordedCameraBubble) {
    if(cameraBubble)this.metadata.cameraBubble={...cameraBubble};
    this.id=id;if(this.failed)return;
    try{for(const source of this.sources)await source.open(id);this.cameraVisible(visible);}catch(reason){this.fail(reason);}
  }
  private fail(_reason:unknown) {
    if(this.failed)return;this.failed=true;this.sources.forEach(s=>s.dispose());
    this.warn('No se pudieron conservar las fuentes para vertical. El video horizontal y su audio continúan grabándose.');
  }
  pause(){this.sources.forEach(s=>s.pause());}
  resume(){if(!this.failed)this.sources.forEach(s=>s.resume());}
  cameraVisible(on:boolean){this.sources[1]?.visible(on);}
  sample(cursor:CursorState,time:number) {
    if(this.failed||!this.cursorMapping||!cursor.visible)return;
    const points=this.metadata.cursor,last=points.at(-1);if(last&&time-last.time<this.interval)return;
    const crop=this.metadata.crop,x=unit((cursor.x-crop.x)/crop.width),y=unit((cursor.y-crop.y)/crop.height);
    points.push(smoothPoint(last,{time,x,y}));
    if(points.length>=60000){this.metadata.cursor=points.filter((_,index)=>index%2===0);this.interval*=2;}
  }
  async finish(duration:number) {
    let timer:number|undefined;
    try{
      if(this.failed)throw new Error('Fuentes no disponibles.');
      await Promise.race([Promise.all(this.sources.map(s=>s.finish(duration))),new Promise<never>((_,reject)=>{timer=window.setTimeout(()=>reject(new Error('La codificación no terminó a tiempo.')),10000);})]);
      if(this.failed)throw new Error('Las fuentes no se pudieron guardar.');
      this.metadata.duration=duration;await window.desktop.finishSources(this.id,this.metadata,duration);
    }catch(reason){this.fail(reason);this.sources.forEach(s=>s.dispose());await window.desktop.abortSources(this.id).catch(()=>{});}
    finally{window.clearTimeout(timer);}
  }
  dispose(){this.failed=true;this.sources.forEach(s=>s.dispose());if(this.id)void window.desktop.abortSources(this.id).catch(()=>{});}
}
function smoothPoint(last:ReframeSources['cursor'][number]|undefined,point:ReframeSources['cursor'][number]) {
  if(!last)return point;const weight=1-Math.exp(-(point.time-last.time)/.12);
  return {time:point.time,x:last.x+(point.x-last.x)*weight,y:last.y+(point.y-last.y)*weight};
}
