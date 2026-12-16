import {progressivePages} from '../../shared/caption-words';
import fs from 'node:fs/promises';
import path from 'node:path';
import {captionZone,captionColor,captionOutline,captionsEnabled,validateCaptionPlan,type CaptionDocument} from '../../shared/captions';
import type {EditorFormat} from '../../shared/reframe';

const time=(seconds:number)=>{const centis=Math.round(seconds*100);return `${Math.floor(centis/360000)}:${String(Math.floor(centis/6000)%60).padStart(2,'0')}:${String(Math.floor(centis/100)%60).padStart(2,'0')}.${String(centis%100).padStart(2,'0')}`;};
const escape=(text:string)=>text.replace(/\\/g,'\\\u200b').replace(/\{/g,'\\{').replace(/\}/g,'\\}');
export function subtitleASS(format:EditorFormat,width:number,doc:CaptionDocument,input:unknown){
  const plan=validateCaptionPlan(input,doc),z=captionZone(format,width),light=captionColor(format)!=='#ffffff';
  const outline=captionOutline(format,width),edge=light?'&H00FFFFFF':'&H00000000',color=light?'&H00322820':'&H00FFFFFF',shadow=light?'&H80FFFFFF':'&H80000000';
  const rows=['[Script Info]','ScriptType: v4.00+',`PlayResX: ${width}`,`PlayResY: ${width*9/16}`,'WrapStyle: 2','ScaledBorderAndShadow: yes','','[V4+ Styles]','Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',`Style: Caption,Noto Sans,${z.fontSize},${color},${color},${edge},${shadow},0,0,0,0,100,100,0,0,1,${outline},1,8,0,0,0,1`,'','[Events]','Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'];
  doc.cues.forEach((cue,i)=>{for(const p of progressivePages(cue,plan.entries[i].pages)){const y=z.y+(z.height-p.lines.length*z.lineHeight)/2;p.lines.forEach((line,index)=>rows.push(`Dialogue: 0,${time(p.start)},${time(p.end)},Caption,,0,0,0,,{\\an8\\pos(${z.x+z.width/2},${y+index*z.lineHeight})\\fad(0,0)}${escape(line)}{\\alpha&HFF&}${escape(p.fullLines[index].slice(line.length))}`));}});
  return rows.join('\n');
}
export async function writeSubtitleAssets(workspace:string,font:string,format:EditorFormat,width:number,doc:CaptionDocument|null,input:unknown){
  if(!captionsEnabled(format))return false;
  if(!doc)throw new Error('Los subtítulos aún no están listos. Espera o exporta sin subtítulos.');
  if(!doc.cues.length)return false;
  const ass=subtitleASS(format,width,doc,input);await fs.copyFile(font,path.join(workspace,'NotoSans-SemiBold.ttf'));await fs.writeFile(path.join(workspace,'subtitles.ass'),ass,'utf8');return true;
}
