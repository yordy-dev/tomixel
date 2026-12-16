import {captionTextBox} from '../../shared/caption-geometry';
import {progressivePages,captionWords} from '../../shared/caption-words';
import fs from 'node:fs/promises';
import path from 'node:path';
import {captionZone,captionColor,captionOutline,captionAppearance,captionsEnabled,validateCaptionPlan,type CaptionDocument} from '../../shared/captions';
import type {EditorFormat} from '../../shared/reframe';
const time=(seconds:number)=>{const c=Math.round(seconds*100);return `${Math.floor(c/360000)}:${String(Math.floor(c/6000)%60).padStart(2,'0')}:${String(Math.floor(c/100)%60).padStart(2,'0')}.${String(c%100).padStart(2,'0')}`;};
const escape=(text:string)=>text.replace(/\\/g,'\\\u200b').replace(/\{/g,'\\{').replace(/\}/g,'\\}');
const color=(hex:string)=>'&H'+hex.slice(5,7)+hex.slice(3,5)+hex.slice(1,3)+'&';
function rounded(w:number,h:number,r:number){return `m ${r} 0 l ${w-r} 0 b ${w} 0 ${w} 0 ${w} ${r} l ${w} ${h-r} b ${w} ${h} ${w} ${h} ${w-r} ${h} l ${r} ${h} b 0 ${h} 0 ${h} 0 ${h-r} l 0 ${r} b 0 0 0 0 ${r} 0`;}
export function subtitleASS(format:EditorFormat,width:number,doc:CaptionDocument,input:unknown){
 const plan=validateCaptionPlan(input,doc),z=captionZone(format,width),style=captionAppearance(format),ink=captionColor(format),outline=captionOutline(format,width),scale=z.scale;
 const edge=ink==='#ffffff'?'&H00000000':'&H00FFFFFF',shadow=ink==='#ffffff'?'&H80000000':'&H80FFFFFF';
 const rows=['[Script Info]','ScriptType: v4.00+',`PlayResX: ${width}`,`PlayResY: ${z.frameHeight}`,'WrapStyle: 2','ScaledBorderAndShadow: yes','','[V4+ Styles]','Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',`Style: Caption,Noto Sans,${z.fontSize},${color(ink)},${color(ink)},${edge},${shadow},${style.weight===700?-1:0},0,0,0,100,100,0,0,1,${outline},${style.shadow?1:0},8,0,0,0,1`,'','[Events]','Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'];
 doc.cues.forEach((cue,i)=>{const entry=plan.entries[i],words=captionWords(cue);for(const [frameIndex,frame] of progressivePages(cue,entry.pages,style.reveal==='word').entries()){const y=z.y+(z.height-frame.lines.length*z.lineHeight)/2,start=time(frame.start),end=time(frame.end);if(start===end)continue;
  if(style.background){const pageIndex=entry.pages.findIndex(p=>p.join(' ')===frame.fullLines.join(' ')),measures=style.reveal==='word'?[entry.wordWidths?.[frame.count-1]??words[frame.count-1].text.length*z.fontSize*.55]:entry.widths?.[pageIndex]||frame.fullLines.map(l=>l.length*z.fontSize*.55),visible=style.reveal==='word'?measures:entry.revealWidths?.[frameIndex]||frame.lines.map((l,i)=>measures[i]*l.length/Math.max(1,frame.fullLines[i].length)),box=captionTextBox(z,y,measures,visible),alpha=Math.round((1-style.opacity)*255).toString(16).padStart(2,'0');if(box)rows.push(`Dialogue: 0,${start},${end},Caption,,0,0,0,,{\\an7\\pos(${box.x-12*scale},${box.y-6*scale})\\bord0\\shad0\\c${color(style.backgroundColor)}\\alpha&H${alpha}&\\p1}${rounded(box.width+24*scale,box.height+12*scale,8*scale)}`);}
  const active=words[frame.count-1].text;frame.lines.forEach((line,index)=>{let visible=escape(line);if(style.reveal==='accent'&&line.endsWith(active))visible=escape(line.slice(0,-active.length))+`{\\c${color(style.accent)}}`+escape(active);rows.push(`Dialogue: 1,${start},${end},Caption,,0,0,0,,{\\an8\\pos(${z.x+z.width/2},${y+index*z.lineHeight})\\fad(0,0)}${visible}{\\alpha&HFF&}${escape(frame.fullLines[index].slice(line.length))}`);});
 }});return rows.join('\n');
}
export async function writeSubtitleAssets(workspace:string,font:string,format:EditorFormat,width:number,doc:CaptionDocument|null,input:unknown){
 if(!captionsEnabled(format))return false;if(!doc)throw new Error('Los subtítulos aún no están listos. Espera o exporta sin subtítulos.');if(!doc.cues.length)return false;
 const ass=subtitleASS(format,width,doc,input),weight=captionAppearance(format).weight,name=weight===400?'NotoSans-Regular.ttf':weight===700?'NotoSans-Bold.ttf':'NotoSans-SemiBold.ttf';await fs.copyFile(path.join(path.dirname(font),name),path.join(workspace,name));await fs.writeFile(path.join(workspace,'subtitles.ass'),ass,'utf8');return true;
}
