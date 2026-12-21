import {captionsEnabled,captionAppearance,type CaptionDocument} from '../../shared/captions';
import {loadCaptionFont} from '../services/caption-render';
import { useEffect, useRef, useState,type RefObject } from 'react';
import { type EditorFormat, type EditorSources } from '../../shared/reframe';
import { outputRatios } from '../../shared/presentation';
import {presentationPreviewWidth} from '../../shared/presentation-quality';
import { paintPresentation } from '../services/presentation-render';

export function paintVertical(context: CanvasRenderingContext2D, screen: HTMLVideoElement, camera: HTMLVideoElement, sources: EditorSources, format: EditorFormat, time: number, width: number,captions?:CaptionDocument|null) {
  return paintPresentation(context,screen,camera,sources,format,time,width,captions);
}

class VerticalPlayback {
  private videos: HTMLVideoElement[];
  private frame=0;private idleFrame=0;private alive=true;private failed=false;private paintedAt=0;private firstPaint=true;private syncPending=false;
  private observer:ResizeObserver|null=null;private bounds={width:0,height:0};
  private events=['play','pause','seeking','seeked','timeupdate','ended'];
  constructor(private main: HTMLVideoElement,private context: CanvasRenderingContext2D,private sources: EditorSources,private format:()=>EditorFormat,private fail:(error:unknown)=>void,private ready:()=>void,private captions:()=>CaptionDocument|null=()=>null) {
    this.report=this.report.bind(this);
    this.videos=[sources.screenUrl,sources.cameraUrl].map(src=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.crossOrigin='anonymous';v.preload='auto';v.src=src;return v;});
    this.videos.forEach(v=>{v.addEventListener('loadedmetadata',this.sync);v.addEventListener('loadeddata',this.sync);v.addEventListener('seeked',this.invalidate);v.addEventListener('error',this.report);});
    this.events.forEach(e=>main.addEventListener(e,this.sync));
    const parent=context.canvas.parentElement;if(parent){this.bounds={width:parent.clientWidth,height:parent.clientHeight};this.observer=new ResizeObserver(this.resize);this.observer.observe(parent);}
    window.addEventListener('resize',this.resize);document.addEventListener('fullscreenchange',this.resize);this.sync();
  }
  private resize=()=>{
    const parent=this.context.canvas.parentElement;
    if(!this.alive||!parent)return;
    this.bounds={width:parent.clientWidth,height:parent.clientHeight};
    this.invalidate();
  };
  private renderWidth(format:EditorFormat) {
    const canvas=this.context.canvas;
    const [rw,rh]=outputRatios[format.output==='original'?'horizontal':format.output];
    const maxHeight=this.bounds.height||560;
    const visible=Math.max(1,Math.min(this.bounds.width,maxHeight*rw/rh));
    const width=`${visible}px`,height=`${visible*rh/rw}px`;
    if(canvas.style.width!==width)canvas.style.width=width;if(canvas.style.height!==height)canvas.style.height=height;
    return presentationPreviewWidth(format,this.sources,visible,window.devicePixelRatio,!this.main.paused&&!this.main.ended);
  }
  private report() { if(!this.alive||this.failed)return;this.failed=true;this.fail(new Error('No se pudo leer una fuente del formato. El video original permanece disponible.')); }
  private start(v: HTMLVideoElement) { void v.play().catch(reason=>{if(this.alive&&!this.main.paused&&(reason as Error).name!=='AbortError')this.report();}); }
  private syncVideo(v: HTMLVideoElement) {
    const paused=this.main.paused||this.main.ended;
    const limit = paused ? .015 : .15;
    const target = Number.isFinite(v.duration) ? Math.min(this.main.currentTime,Math.max(0,v.duration-.001)) : this.main.currentTime;
    if(v.readyState>=1&&Math.abs(v.currentTime-target)>limit)v.currentTime=target;
    // A shorter auxiliary track holds its last frame instead of restarting.
    if(paused||v.ended){if(!v.paused)v.pause();}
    else if(v.paused)this.start(v);
  }
  private sync = () => {
    if (!this.alive) return;
    this.syncPending=true;
    this.invalidate();
  };
  invalidate = () => {
    if(!this.alive)return;
    if(!this.frame)this.frame=requestAnimationFrame(this.draw);
    // Windows can throttle animation frames while another window covers the editor.
    if((this.main.paused||this.main.ended)&&!this.idleFrame)this.idleFrame=window.setTimeout(()=>this.draw(performance.now()),34);
  };
  private cancelFrame() {
    cancelAnimationFrame(this.frame);window.clearTimeout(this.idleFrame);
    this.frame=0;this.idleFrame=0;
  }
  private draw = (now:number) => {
    this.cancelFrame();
    if(!this.alive)return;
    if(this.syncPending){
      this.syncPending=false;
      // currentTime already holds the requested destination while the main track seeks.
      this.videos.forEach(video=>this.syncVideo(video));
    }
    const active=!this.main.paused&&!this.main.ended;
    if(!active||now-this.paintedAt>=1000/Math.min(30,this.sources.fps||30)-1)this.paint(now);
    if(active)this.invalidate();
  };
  private paint(now:number) {
    const format=this.format(),painted=paintVertical(this.context,this.videos[0],this.videos[1],this.sources,format,this.main.currentTime,this.renderWidth(format),this.captions());this.paintedAt=now;
    if(painted&&this.firstPaint){this.firstPaint=false;this.context.canvas.dataset.ready='true';this.ready();}
  }
  release() {
    this.alive=false;this.cancelFrame();this.events.forEach(e=>this.main.removeEventListener(e,this.sync));
    this.observer?.disconnect();window.removeEventListener('resize',this.resize);document.removeEventListener('fullscreenchange',this.resize);
    this.videos.forEach(v=>{v.removeEventListener('loadedmetadata',this.sync);v.removeEventListener('loadeddata',this.sync);v.removeEventListener('seeked',this.invalidate);v.removeEventListener('error',this.report);v.pause();v.removeAttribute('src');v.load();});
  }
}
export function VerticalPreview({ master, canvasRef, sources, format, click, doubleClick, fail,captions=null }: { master: RefObject<HTMLVideoElement | null>; canvasRef: RefObject<HTMLCanvasElement | null>; sources: EditorSources; format: EditorFormat; click: (event: React.MouseEvent<HTMLCanvasElement>) => void; doubleClick: () => void; fail: (error: unknown) => void;captions?:CaptionDocument|null }) {
  const subtitle=useRef(captions);subtitle.current=captions;
  const latest=useRef(format),playback=useRef<VerticalPlayback|null>(null);latest.current=format;
  const [ready,setReady]=useState(false);
  const weight=captionsEnabled(format)&&captions?.cues.length ? captionAppearance(format).weight : null;
  useEffect(()=>{playback.current?.invalidate();},[format,captions]);
  useEffect(()=>{
    if(weight===null)return;
    let active=true;
    void loadCaptionFont(weight).then(()=>{if(active)playback.current?.invalidate();}).catch(reason=>{if(active)fail(reason);});
    return()=>{active=false;};
  },[weight,fail]);
  useEffect(()=>{
    const main=master.current,context=canvasRef.current?.getContext('2d',{alpha:false});if(!main||!context)return;
    setReady(false);delete context.canvas.dataset.ready;
    const controller=new VerticalPlayback(main,context,sources,()=>latest.current,fail,()=>setReady(true),()=>subtitle.current);playback.current=controller;
    return ()=>{controller.release();playback.current=null;};
  },[sources.screenUrl,sources.cameraUrl,master]);
  const ratio=outputRatios[format.output==='original'?'horizontal':format.output];
  return <><canvas ref={canvasRef} className="vertical-preview-canvas" style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}} aria-label="Vista previa de la composición elegida" onClick={click} onDoubleClick={doubleClick}/>{!ready&&<span className="composition-loading" role="status">Preparando formato…</span>}</>;
}
