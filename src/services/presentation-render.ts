import {paintCaptions,captionPlan,loadCaptionFont} from './caption-render';
import {captionsEnabled,captionAppearance,type CaptionDocument} from '../../shared/captions';
import {fillRect,formatLayout,framingAt,type EditorFormat,type EditorSources} from '../../shared/reframe';
import {gradientLine,type PresentationLayout,type Rect} from '../../shared/presentation';
import type {PresentationAssets} from '../../shared/types';

function surface(width:number,height:number) { const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;return canvas; }
function quality(ctx:CanvasRenderingContext2D) {ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';return ctx;}
function context(canvas:HTMLCanvasElement) { const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo preparar la composición.');return quality(ctx); }
function roundPath(ctx:CanvasRenderingContext2D,rect:Rect,radius:number) {
  const {x,y,width:w,height:h}=rect,r=Math.max(0,Math.min(radius,w/2,h/2));ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function background(ctx:CanvasRenderingContext2D,layout:PresentationLayout) {
  const p=gradientLine(layout.background,layout.width,layout.height),gradient=ctx.createLinearGradient(p.x0,p.y0,p.x1,p.y1);gradient.addColorStop(0,layout.background.colors[0]);gradient.addColorStop(1,layout.background.colors[1]);ctx.fillStyle=gradient;ctx.fillRect(0,0,layout.width,layout.height);
}
function shadow(ctx:CanvasRenderingContext2D,rect:Rect,radius:number,blur:number) {
  if(!blur)return;ctx.save();ctx.shadowBlur=blur;ctx.shadowOffsetY=blur*.35;ctx.shadowColor='#17233245';ctx.fillStyle='#171a1f';roundPath(ctx,rect,radius);ctx.fill();ctx.restore();
}
export function presentationLayers(layout:PresentationLayout) {
  const base=surface(layout.width,layout.height),decoration=surface(layout.width,layout.height),bg=context(base),deco=context(decoration);
  background(bg,layout);shadow(bg,layout.screen,layout.screenRadius,layout.shadow);
  if(layout.border){
    shadow(deco,layout.camera,layout.cameraRadius,Math.max(layout.shadow,layout.width*.008));
    const b=layout.border,r=layout.camera;deco.fillStyle='#fff';roundPath(deco,{x:r.x-b,y:r.y-b,width:r.width+b*2,height:r.height+b*2},layout.cameraRadius+b);deco.fill();
  }
  if(layout.title){const t=layout.title;deco.font=`600 ${t.size}px "Segoe UI",sans-serif`;deco.textBaseline='middle';deco.fillStyle=titleColor(layout);deco.fillText(t.text,t.x,t.y,layout.width*.6);}
  return {base,decoration};
}
function titleColor(layout:PresentationLayout) { const rgb=layout.background.colors.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));const luminance=rgb.reduce((sum,c)=>sum+c[0]*.2126+c[1]*.7152+c[2]*.0722,0)/2;return luminance>145?'#29323d':'#fff'; }
function mask(rect:Rect,radius:number) { const canvas=surface(rect.width,rect.height),ctx=context(canvas);ctx.fillStyle='#000';ctx.fillRect(0,0,rect.width,rect.height);ctx.fillStyle='#fff';roundPath(ctx,{x:0,y:0,width:rect.width,height:rect.height},radius);ctx.fill();return canvas; }
function png(canvas:HTMLCanvasElement):Promise<ArrayBuffer> { return new Promise((resolve,reject)=>canvas.toBlob(blob=>{if(blob)void blob.arrayBuffer().then(resolve,reject);else reject(new Error('No se pudo preparar el fondo para exportar.'));},'image/png')); }
export async function makePresentationAssets(format:EditorFormat,width:number,sources?:EditorSources,captions?:CaptionDocument|null):Promise<PresentationAssets> {
  if(captionsEnabled(format)&&captions?.cues.length)await loadCaptionFont(captionAppearance(format).weight);const layout=formatLayout(format,width,sources);if(captionsEnabled(format)&&captions?.cues.length)layout.title=null;const layers=presentationLayers(layout);
  const [base,decoration,screenMask,cameraMask]=await Promise.all([png(layers.base),png(layers.decoration),png(mask(layout.screen,layout.screenRadius)),png(mask(layout.camera,layout.cameraRadius))]);
  return {width:layout.width,height:layout.height,base,decoration,screenMask,cameraMask,...(captionsEnabled(format)&&captions?.cues.length?{captions:captionPlan(captions,format,width)}:{})};
}
interface PaintCache {key:string;layout:PresentationLayout;base:HTMLCanvasElement;decoration:HTMLCanvasElement;fit:HTMLCanvasElement;format:EditorFormat;width:number;sources:EditorSources;captioned:boolean}
const cache=new WeakMap<CanvasRenderingContext2D,PaintCache>();
function paintCache(ctx:CanvasRenderingContext2D,format:EditorFormat,width:number,sources:EditorSources,captions?:CaptionDocument|null) {
  const captioned=captionsEnabled(format)&&!!captions?.cues.length,previous=cache.get(ctx);
  if(previous?.format===format&&previous.width===width&&previous.sources===sources&&previous.captioned===captioned)return previous;
  const layout=formatLayout(format,width,sources);
  if(captioned)layout.title=null;
  const key=JSON.stringify(layout),inputs={format,width,sources,captioned};
  if(previous?.key===key){Object.assign(previous,inputs);return previous;}
  const layers=presentationLayers(layout),next={key,layout,...layers,...inputs,fit:surface(layout.screen.width,layout.screen.height)};
  cache.set(ctx,next);
  return next;
}
export function screenFraming(format:EditorFormat,sources:EditorSources,time:number) { return format.output==='horizontal'?{x:.5,y:.5,fit:1}:framingAt(format,sources.cursor,time,sources.duration); }
function paintScreen(ctx:CanvasRenderingContext2D,screen:HTMLVideoElement,sources:EditorSources,format:EditorFormat,time:number,layers:PaintCache) {
  const {screen:target}=layers.layout,crop=sources.crop,sw=screen.videoWidth*crop.width,sh=screen.videoHeight*crop.height,sx=screen.videoWidth*crop.x,sy=screen.videoHeight*crop.y;
  const at=screenFraming(format,sources,time),rect=fillRect(sw,sh,target.width,target.height,at);
  ctx.save();roundPath(ctx,target,layers.layout.screenRadius);ctx.clip();
  if(at.fit<1)ctx.drawImage(screen,sx+rect.x,sy+rect.y,rect.width,rect.height,target.x,target.y,target.width,target.height);
  const scale=Math.min(target.width/sw,target.height/sh),w=sw*scale,h=sh*scale;
  if(at.fit===1)ctx.drawImage(screen,sx,sy,sw,sh,target.x+(target.width-w)/2,target.y+(target.height-h)/2,w,h);
  else if(at.fit>0){
    const fit=context(layers.fit);
    fit.drawImage(layers.base,target.x,target.y,target.width,target.height,0,0,target.width,target.height);fit.drawImage(screen,sx,sy,sw,sh,(target.width-w)/2,(target.height-h)/2,w,h);
    ctx.globalAlpha=at.fit;ctx.drawImage(layers.fit,target.x,target.y);
  }
  ctx.restore();
}
export function paintPresentation(ctx:CanvasRenderingContext2D,screen:HTMLVideoElement,camera:HTMLVideoElement,sources:EditorSources,format:EditorFormat,time:number,width:number,captions?:CaptionDocument|null) {
  if(screen.readyState<2||camera.readyState<2)return false;
  const layers=paintCache(ctx,format,width,sources,captions),layout=layers.layout;
  if(ctx.canvas.width!==layout.width||ctx.canvas.height!==layout.height){ctx.canvas.width=layout.width;ctx.canvas.height=layout.height;}
  quality(ctx);
  ctx.drawImage(layers.base,0,0);paintScreen(ctx,screen,sources,format,time,layers);ctx.drawImage(layers.decoration,0,0);
  const target=layout.camera,rect=fillRect(camera.videoWidth,camera.videoHeight,target.width,target.height,{x:.5,y:.5});
  ctx.save();roundPath(ctx,target,layout.cameraRadius);ctx.clip();
  if(sources.mirror){ctx.translate(target.x*2+target.width,0);ctx.scale(-1,1);}
  ctx.drawImage(camera,rect.x,rect.y,rect.width,rect.height,target.x,target.y,target.width,target.height);ctx.restore();paintCaptions(ctx,format,time,width,captions);return true;
}
