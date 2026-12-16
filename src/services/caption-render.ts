import {progressivePages} from '../../shared/caption-words';
import {captionAt,captionColor,captionOutline,captionFont,captionZone,captionsEnabled,wrapCaption,type CaptionDocument,type CaptionPlan} from '../../shared/captions';
import type {EditorFormat} from '../../shared/reframe';

let loaded:Promise<FontFace[]>|null=null;
export const loadCaptionFont=()=>loaded ||= document.fonts.load(`600 44px "${captionFont}"`).then(fonts=>{cache=new WeakMap();return fonts;});
let cache=new WeakMap<CaptionDocument,Map<string,CaptionPlan>>();
const previewCache=new WeakMap<CaptionDocument,Map<string,string[][]>>();
export function captionPlan(document:CaptionDocument,format:EditorFormat,width:number):CaptionPlan {
  let plans=cache.get(document);if(!plans){plans=new Map();cache.set(document,plans);}const key=`${width}/${format.horizontal?.position}`;const previous=plans.get(key);if(previous)return previous;
  const zone=captionZone(format,width),ctx=window.document.createElement('canvas').getContext('2d')!;ctx.font=`600 ${zone.fontSize}px "${captionFont}"`;
  const plan={revision:document.revision,entries:document.cues.map(c=>({id:c.id,pages:wrapCaption(c.text,t=>ctx.measureText(t).width,zone.width)}))};plans.set(key,plan);return plan;
}
export function paintCaptions(ctx:CanvasRenderingContext2D,format:EditorFormat,time:number,width:number,document?:CaptionDocument|null){
  if(!document||!captionsEnabled(format))return;const cue=captionAt(document.cues,time);if(!cue)return;
  let entries=previewCache.get(document);if(!entries){entries=new Map();previewCache.set(document,entries);}const key=`${cue.id}/${width}/${window.document.fonts.check(`600 44px "${captionFont}"`)}`;let pages=entries.get(key);
  if(!pages){const z=captionZone(format,width);ctx.save();ctx.font=`600 ${z.fontSize}px "${captionFont}"`;pages=wrapCaption(cue.text,t=>ctx.measureText(t).width,z.width);ctx.restore();entries.set(key,pages);}
  const page=progressivePages(cue,pages).find(p=>time>=p.start&&time<p.end);if(!page)return;
  const zone=captionZone(format,width),y=zone.y+(zone.height-page.lines.length*zone.lineHeight)/2;
  ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,(time-cue.start)/.08,(cue.end-time)/.08));ctx.font=`600 ${zone.fontSize}px "${captionFont}"`;ctx.textAlign='left';ctx.textBaseline='top';ctx.fillStyle=captionColor(format);ctx.shadowColor=ctx.fillStyle==='#ffffff'?'#0009':'#fff8';ctx.shadowBlur=width/1920*2;
  const outline=captionOutline(format,width);ctx.strokeStyle=ctx.fillStyle==='#ffffff'?'#000':'#fff';ctx.lineWidth=outline*2;ctx.lineJoin='round';page.lines.forEach((line,i)=>{if(outline)ctx.strokeText(line,zone.x+(zone.width-ctx.measureText(page.fullLines[i]).width)/2,y+i*zone.lineHeight);ctx.fillText(line,zone.x+(zone.width-ctx.measureText(page.fullLines[i]).width)/2,y+i*zone.lineHeight);});ctx.restore();
}
