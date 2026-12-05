import { useEffect, useRef, useState,type RefObject } from 'react';
import { type EditorFormat, type EditorSources } from '../../shared/reframe';
import { outputRatios } from '../../shared/presentation';
import { paintPresentation } from '../services/presentation-render';

export function paintVertical(context: CanvasRenderingContext2D, screen: HTMLVideoElement, camera: HTMLVideoElement, sources: EditorSources, format: EditorFormat, time: number, width: number) {
  return paintPresentation(context,screen,camera,sources,format,time,width);
}

class VerticalPlayback {
  private videos: HTMLVideoElement[];
  private frame=0;private alive=true;private failed=false;private paintedAt=0;private firstPaint=true;
  private events=['play','pause','seeking','seeked','timeupdate','ended'];
  constructor(private main: HTMLVideoElement,private context: CanvasRenderingContext2D,private sources: EditorSources,private format:()=>EditorFormat,private fail:(error:unknown)=>void,private ready:()=>void) {
    this.sync=this.sync.bind(this);this.draw=this.draw.bind(this);this.report=this.report.bind(this);
    this.videos=[sources.screenUrl,sources.cameraUrl].map(src=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.crossOrigin='anonymous';v.preload='auto';v.src=src;return v;});
    this.videos.forEach(v=>{v.addEventListener('loadedmetadata',this.sync);v.addEventListener('loadeddata',this.sync);v.addEventListener('seeked',this.draw);v.addEventListener('error',this.report);});
    this.events.forEach(e=>main.addEventListener(e,this.sync));this.sync();
  }
  private report() { if(!this.alive||this.failed)return;this.failed=true;this.fail(new Error('No se pudo leer una fuente del formato. El video original permanece disponible.')); }
  private start(v: HTMLVideoElement) { void v.play().catch(reason=>{if(this.alive&&!this.main.paused&&(reason as Error).name!=='AbortError')this.report();}); }
  private syncVideo(v: HTMLVideoElement) {
    const limit = this.main.paused ? .015 : .15;
    if(v.readyState>=1&&Math.abs(v.currentTime-this.main.currentTime)>limit)v.currentTime=Math.min(this.main.currentTime,Number.isFinite(v.duration)?Math.max(0,v.duration-.001):this.main.currentTime);
    // A shorter auxiliary track holds its last frame instead of restarting.
    if(this.main.paused||v.ended)v.pause();else if(v.paused)this.start(v);
  }
  sync() { this.videos.forEach(v=>this.syncVideo(v));this.draw(); }
  private draw() {
    if(!this.alive)return;cancelAnimationFrame(this.frame);
    const now=performance.now(),active=!this.main.paused&&!this.main.ended;
    if(!active||now-this.paintedAt>=1000/Math.min(30,this.sources.fps||30))this.paint(now);
    if(active)this.frame=requestAnimationFrame(this.draw);
  }
  private paint(now:number) {
    const format=this.format(),painted=paintVertical(this.context,this.videos[0],this.videos[1],this.sources,format,this.main.currentTime,format.output==='horizontal'?1280:720);this.paintedAt=now;
    if(painted&&this.firstPaint){this.firstPaint=false;this.context.canvas.dataset.ready='true';this.ready();}
  }
  release() {
    this.alive=false;cancelAnimationFrame(this.frame);this.events.forEach(e=>this.main.removeEventListener(e,this.sync));
    this.videos.forEach(v=>{v.removeEventListener('loadedmetadata',this.sync);v.removeEventListener('loadeddata',this.sync);v.removeEventListener('seeked',this.draw);v.removeEventListener('error',this.report);v.pause();v.removeAttribute('src');v.load();});
  }
}
export function VerticalPreview({ master, canvasRef, sources, format, click, doubleClick, fail }: { master: RefObject<HTMLVideoElement | null>; canvasRef: RefObject<HTMLCanvasElement | null>; sources: EditorSources; format: EditorFormat; click: (event: React.MouseEvent<HTMLCanvasElement>) => void; doubleClick: () => void; fail: (error: unknown) => void }) {
  const latest=useRef(format),playback=useRef<VerticalPlayback|null>(null);latest.current=format;
  const [ready,setReady]=useState(false);
  useEffect(()=>{playback.current?.sync();},[format]);
  useEffect(()=>{
    const main=master.current,context=canvasRef.current?.getContext('2d',{alpha:false});if(!main||!context)return;
    setReady(false);delete context.canvas.dataset.ready;
    const controller=new VerticalPlayback(main,context,sources,()=>latest.current,fail,()=>setReady(true));playback.current=controller;
    return ()=>{controller.release();playback.current=null;};
  },[sources.screenUrl,sources.cameraUrl,master]);
  const ratio=outputRatios[format.output==='original'?'horizontal':format.output];
  return <><canvas ref={canvasRef} className="vertical-preview-canvas" style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}} aria-label="Vista previa de la composición elegida" onClick={click} onDoubleClick={doubleClick}/>{!ready&&<span className="composition-loading" role="status">Preparando formato…</span>}</>;
}
