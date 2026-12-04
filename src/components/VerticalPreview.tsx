import { useEffect, useRef, type RefObject } from 'react';
import { fillRect, framingAt, verticalSize, type EditorFormat, type EditorSources } from '../../shared/reframe';

export function paintVertical(context: CanvasRenderingContext2D, screen: HTMLVideoElement, camera: HTMLVideoElement, sources: EditorSources, format: EditorFormat, time: number, width: number) {
  const size = verticalSize(width, format.cameraShare), crop = sources.crop;
  if (screen.readyState < 2 || camera.readyState < 2) return false;
  if (context.canvas.width !== size.width || context.canvas.height !== size.height) { context.canvas.width = size.width; context.canvas.height = size.height; }
  context.fillStyle = '#171a1f'; context.fillRect(0, 0, size.width, size.height);
  const c = fillRect(camera.videoWidth, camera.videoHeight, size.width, size.cameraHeight, { x: .5, y: .5 });
  context.save();
  if (sources.mirror) { context.translate(size.width, 0); context.scale(-1, 1); }
  context.drawImage(camera, c.x, c.y, c.width, c.height, 0, 0, size.width, size.cameraHeight); context.restore();
  const sw = screen.videoWidth * crop.width, sh = screen.videoHeight * crop.height, sx = screen.videoWidth * crop.x, sy = screen.videoHeight * crop.y;
  const at = framingAt(format, sources.cursor, time, sources.duration), rect = fillRect(sw, sh, size.width, size.screenHeight, at);
  context.drawImage(screen, sx + rect.x, sy + rect.y, rect.width, rect.height, 0, size.cameraHeight, size.width, size.screenHeight);
  if (at.fit > 0) {
    context.save(); context.globalAlpha = at.fit; context.fillRect(0, size.cameraHeight, size.width, size.screenHeight);
    const scale = Math.min(size.width / sw, size.screenHeight / sh), w = sw * scale, h = sh * scale;
    context.drawImage(screen, sx, sy, sw, sh, (size.width - w) / 2, size.cameraHeight + (size.screenHeight - h) / 2, w, h); context.restore();
  }
  return true;
}

class VerticalPlayback {
  private videos: HTMLVideoElement[];
  private frame=0;private alive=true;private failed=false;private paintedAt=0;
  private events=['play','pause','seeking','seeked','timeupdate','ended'];
  constructor(private main: HTMLVideoElement,private context: CanvasRenderingContext2D,private sources: EditorSources,private format:()=>EditorFormat,private fail:(error:unknown)=>void) {
    this.sync=this.sync.bind(this);this.draw=this.draw.bind(this);this.report=this.report.bind(this);
    this.videos=[sources.screenUrl,sources.cameraUrl].map(src=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.crossOrigin='anonymous';v.preload='auto';v.src=src;return v;});
    this.videos.forEach(v=>{v.addEventListener('loadedmetadata',this.sync);v.addEventListener('loadeddata',this.sync);v.addEventListener('seeked',this.draw);v.addEventListener('error',this.report);});
    this.events.forEach(e=>main.addEventListener(e,this.sync));this.sync();
  }
  private report() { if(!this.alive||this.failed)return;this.failed=true;this.fail(new Error('No se pudo leer una fuente del vertical. El video horizontal permanece disponible.')); }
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
    if(!active||now-this.paintedAt>=1000/Math.min(30,this.sources.fps||30)){paintVertical(this.context,this.videos[0],this.videos[1],this.sources,this.format(),this.main.currentTime,720);this.paintedAt=now;}
    if(active)this.frame=requestAnimationFrame(this.draw);
  }
  release() {
    this.alive=false;cancelAnimationFrame(this.frame);this.events.forEach(e=>this.main.removeEventListener(e,this.sync));
    this.videos.forEach(v=>{v.removeEventListener('loadedmetadata',this.sync);v.removeEventListener('loadeddata',this.sync);v.removeEventListener('seeked',this.draw);v.removeEventListener('error',this.report);v.pause();v.removeAttribute('src');v.load();});
  }
}
export function VerticalPreview({ master, canvasRef, sources, format, click, doubleClick, fail }: { master: RefObject<HTMLVideoElement | null>; canvasRef: RefObject<HTMLCanvasElement | null>; sources: EditorSources; format: EditorFormat; click: (event: React.MouseEvent<HTMLCanvasElement>) => void; doubleClick: () => void; fail: (error: unknown) => void }) {
  const latest=useRef(format),playback=useRef<VerticalPlayback|null>(null);latest.current=format;
  useEffect(()=>{playback.current?.sync();},[format]);
  useEffect(()=>{
    const main=master.current,context=canvasRef.current?.getContext('2d',{alpha:false});if(!main||!context)return;
    const controller=new VerticalPlayback(main,context,sources,()=>latest.current,fail);playback.current=controller;
    return ()=>{controller.release();playback.current=null;};
  },[sources.screenUrl,sources.cameraUrl,master]);
  return <canvas ref={canvasRef} className="vertical-preview-canvas" aria-label="Vista previa vertical: cámara arriba y pantalla debajo" onClick={click} onDoubleClick={doubleClick}/>;
}
