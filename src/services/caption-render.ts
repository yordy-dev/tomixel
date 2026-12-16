import {captionTextBox} from '../../shared/caption-geometry';
import {progressivePages,captionWords} from '../../shared/caption-words';
import {captionAt,captionColor,captionOutline,captionAppearance,captionFont,captionZone,captionsEnabled,wrapCaption,type CaptionDocument,type CaptionPlan,type CaptionLines} from '../../shared/captions';
import type {EditorFormat} from '../../shared/reframe';
const entries=new WeakMap<CaptionPlan,Map<string,CaptionLines>>();
const fonts=new Map<number,Promise<FontFace[]>>();
let cache=new WeakMap<CaptionDocument,Map<string,CaptionPlan>>();
export function loadCaptionFont(weight=600){let promise=fonts.get(weight);if(!promise){promise=document.fonts.load(`${weight} 44px "${captionFont}"`).then(f=>{cache=new WeakMap();return f;});fonts.set(weight,promise);}return promise;}
export function captionPlan(document:CaptionDocument,format:EditorFormat,width:number):CaptionPlan{
  let plans=cache.get(document);if(!plans){plans=new Map();cache.set(document,plans);}const style=captionAppearance(format),zone=captionZone(format,width),key=`${zone.width}/${zone.fontSize}/${style.weight}/${zone.scale}`;const previous=plans.get(key);if(previous)return previous;
  const ctx=window.document.createElement('canvas').getContext('2d')!;ctx.font=`${style.weight} ${zone.fontSize}px "${captionFont}"`;
  const plan={revision:document.revision,entries:document.cues.map(c=>{const pages=wrapCaption(c.text,t=>ctx.measureText(t).width,zone.width-24*zone.scale);return {id:c.id,pages,revealWidths:progressivePages(c,pages).map(f=>f.lines.map(line=>ctx.measureText(line).width)),wordWidths:captionWords(c).map(w=>ctx.measureText(w.text).width),widths:pages.map(p=>p.map(line=>ctx.measureText(line).width))};})};if(plans.size>=6)plans.delete(plans.keys().next().value!);plans.set(key,plan);entries.set(plan,new Map(plan.entries.map(e=>[e.id,e])));return plan;
}
export function paintCaptions(ctx:CanvasRenderingContext2D,format:EditorFormat,time:number,width:number,document?:CaptionDocument|null){
  if(!document||!captionsEnabled(format))return;const cue=captionAt(document.cues,time);if(!cue)return;
  const style=captionAppearance(format),entry=entries.get(captionPlan(document,format,width))!.get(cue.id)!;
  const page=progressivePages(cue,entry.pages,style.reveal==='word').find(p=>time>=p.start&&time<p.end);if(!page)return;
  const zone=captionZone(format,width),y=zone.y+(zone.height-page.lines.length*zone.lineHeight)/2,scale=zone.scale;
  ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,(time-cue.start)/.08,(cue.end-time)/.08));ctx.font=`${style.weight} ${zone.fontSize}px "${captionFont}"`;ctx.textAlign='left';ctx.textBaseline='top';
  if(style.background){const box=captionTextBox(zone,y,page.fullLines.map(line=>ctx.measureText(line).width),page.lines.map(line=>ctx.measureText(line).width));if(box){ctx.save();ctx.globalAlpha*=style.opacity;ctx.fillStyle=style.backgroundColor;ctx.beginPath();ctx.roundRect(box.x-12*scale,box.y-6*scale,box.width+24*scale,box.height+12*scale,8*scale);ctx.fill();ctx.restore();}}
  ctx.fillStyle=captionColor(format);ctx.shadowColor=style.shadow?(ctx.fillStyle==='#ffffff'?'#0009':'#fff8'):'transparent';ctx.shadowBlur=style.shadow?2*scale:0;
  const outline=captionOutline(format,width),active=captionWords(cue)[page.count-1].text;ctx.strokeStyle=ctx.fillStyle==='#ffffff'?'#000':'#fff';ctx.lineWidth=outline*2;ctx.lineJoin='round';
  page.lines.forEach((line,i)=>{const x=zone.x+(zone.width-ctx.measureText(page.fullLines[i]).width)/2;if(outline)ctx.strokeText(line,x,y+i*zone.lineHeight);ctx.fillText(line,x,y+i*zone.lineHeight);if(style.reveal==='accent'&&line.endsWith(active)){const left=x+ctx.measureText(line.slice(0,-active.length)).width;ctx.save();ctx.fillStyle=style.accent;ctx.fillText(active,left,y+i*zone.lineHeight);ctx.restore();}});ctx.restore();
}
