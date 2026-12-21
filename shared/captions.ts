import {presetBackground,outputRatios} from './presentation';
import {supportsCaptions} from './caption-placement';
export {supportsCaptions,withCaptionPosition} from './caption-placement';
import type {EditorFormat} from './reframe';
import {tokenWords,type CaptionWord} from './caption-words';
import {normalizeCaptionStyle} from './caption-style';
import {progressivePages} from './caption-words';
export const captionAppearance=(format:EditorFormat)=>normalizeCaptionStyle(format.captionStyle);
export interface CaptionCue {id:string;start:number;end:number;text:string;words?:CaptionWord[]}
export interface CaptionDocument {version:1;revision:number;source:'microphone'|'mixed';language:'es';cues:CaptionCue[]}
export interface CaptionState {id:string;phase:'idle'|'downloading'|'transcribing'|'ready'|'empty'|'error'|'paused';message:string;percent?:number;document:CaptionDocument|null;source:'microphone'|'mixed'}
export interface CaptionLines {id:string;pages:string[][];widths?:number[][];wordWidths?:number[];revealWidths?:number[][]}
export interface CaptionPlan {revision:number;entries:CaptionLines[]}
export const captionFont='Noto Sans';
export const isPresentation=(format:EditorFormat)=>format.output==='horizontal'&&format.horizontal?.design==='presentacion';
export const captionsEnabled=(format:EditorFormat)=>supportsCaptions(format)&&format.captionsEnabled!==false;
export function captionText(input:unknown) {
  if(typeof input!=='string'||input.length>1000||/[\x00-\x08\x0b-\x1f]/.test(input))throw new Error('El texto del subtítulo no es válido.');
  return input.replace(/\s+/g,' ').trim();
}
function captionHeader(input:unknown):CaptionDocument {
  const d=input as CaptionDocument;
  if(!d||d.version!==1||!Number.isSafeInteger(d.revision)||d.revision<1||!['microphone','mixed'].includes(d.source)||d.language!=='es'||!Array.isArray(d.cues)||d.cues.length>100000)throw new Error('Los subtítulos no son válidos.');return d;
}
function captionCue(input:CaptionCue,duration:number):CaptionCue {
  const c=input;
  if(!c||typeof c.id!=='string'||!/^c[\w-]{1,80}$/.test(c.id)||![c.start,c.end].every(Number.isFinite)||c.start<0||c.end<=c.start||c.end>duration+.5)throw new Error('Los tiempos del subtítulo no son válidos.');
  const text=captionText(c.text);if(!text)throw new Error('El subtítulo está vacío.');
  if(c.words!==undefined){let previous=c.start;if(!Array.isArray(c.words)||c.words.length>1000||c.words.map(w=>w?.text).join(' ')!==text)throw new Error('Las palabras no coinciden con el subtítulo.');for(const w of c.words){if(!w||![w.start,w.end].every(Number.isFinite)||w.start<previous||w.end<w.start||w.end>c.end+.001)throw new Error('Los tiempos de las palabras no son válidos.');previous=w.end;}}
  return {id:c.id,start:c.start,end:c.end,text,...(c.words?{words:c.words.map(w=>({text:w.text,start:w.start,end:w.end}))}:{})};
}
export function normalizeCaptions(input:unknown,duration:number):CaptionDocument {
  const d=captionHeader(input);let previous=0;const ids=new Set<string>();
  const cues=d.cues.map(value=>{const c=captionCue(value,duration);if(ids.has(c.id)||c.start<previous)throw new Error('Los subtítulos se superponen o repiten identificadores.');ids.add(c.id);previous=c.end;return c;});
  return {version:1,revision:d.revision,source:d.source,language:'es',cues};
}
function whisperSegment(raw:unknown,offset:number,duration:number,previous:number,index:number):CaptionCue|undefined {
  const s=raw as {offsets?:{from:number;to:number};text?:string;tokens?:unknown[]};if(!s||!s.offsets||![s.offsets.from,s.offsets.to].every(Number.isFinite))throw new Error('La transcripción no contiene tiempos válidos.');
  const start=Math.max(offset+s.offsets.from/1000,previous),end=Math.min(duration,offset+s.offsets.to/1000),text=captionText(s.text);
  const words=tokenWords(s.tokens,offset,end).map(w=>({...w,start:Math.max(start,w.start),end:Math.max(start,w.end)}));
  if(text&&end>start&&!/^\[[^\]]*\]$/.test(text)){const timed=words.length&&words.map(w=>w.text).join(' ')===text;return {id:`c${Math.round(start*1000)}-${index}`,start:timed?Math.max(start,words[0].start):start,end,text,...(timed?{words}:{})};}
}
export function whisperCues(input:unknown,offset:number,duration:number):CaptionCue[] {
  const list=(input as {transcription?:unknown[]})?.transcription;if(!Array.isArray(list))throw new Error('El motor no devolvió una transcripción válida.');
  const result:CaptionCue[]=[];for(const raw of list){const cue=whisperSegment(raw,offset,duration,result.at(-1)?.end??0,result.length);if(cue)result.push(cue);}return result;
}
export function captionZone(format:EditorFormat,width:number) {
  const output=supportsCaptions(format)?format.output:'horizontal',ratio=outputRatios[output],frameHeight=width*ratio[1]/ratio[0];
  const scale=width/(output==='horizontal'?1920:1080),size=captionAppearance(format).size,fontSize=scale*size,lineHeight=scale*56*size/44;
  const presentation=isPresentation(format),zoneWidth=width*(presentation?.62:output==='horizontal'?.82:.88),height=presentation?frameHeight*.16:lineHeight*2;
  const x=presentation?width*(!format.horizontal?.position.endsWith('right')?.26:.12):(width-zoneWidth)/2,y=presentation?frameHeight*.815:frameHeight*.80-height/2;
  const position=format.captionPositions?.[output],padding=16*scale;
  const bounds={left:padding,right:width-zoneWidth-padding,top:padding,bottom:frameHeight-height-padding};
  return {x:position?Math.max(bounds.left,Math.min(bounds.right,position.x*width-zoneWidth/2)):x,y:position?Math.max(bounds.top,Math.min(bounds.bottom,position.y*frameHeight-height/2)):y,width:zoneWidth,height,fontSize,lineHeight,scale,frameHeight,bounds};
}
export function wrapCaption(text:string,measure:(text:string)=>number,width:number):string[][] {
  const lines:string[]=[];let line='';
  for(const word of text.split(' ')){
    const candidate=line?`${line} ${word}`:word;
    if(measure(candidate)<=width){line=candidate;continue;}
    if(line){lines.push(line);line='';}
    if(measure(word)<=width){line=word;continue;}
    for(const char of word){if(measure(line+char)>width&&line){lines.push(line);line='';}line+=char;}
  }
  if(line)lines.push(line);
  const pages:string[][]=[];for(let i=0;i<lines.length;i+=2)pages.push(lines.slice(i,i+2));return pages;
}
export function timedCaptionPages(cue:CaptionCue,pages:string[][]) {
  const weights=pages.map(p=>p.join(' ').length),total=weights.reduce((a,b)=>a+b,0);let cursor=cue.start;
  return pages.map((lines,i)=>{const start=cursor;cursor=i===pages.length-1?cue.end:cursor+(cue.end-cue.start)*weights[i]/total;return {start,end:cursor,lines};});
}
export function captionAt(cues:CaptionCue[],time:number):CaptionCue|undefined {
  let low=0,high=cues.length-1;
  while(low<=high){const mid=(low+high)>>1,c=cues[mid];if(time<c.start)high=mid-1;else if(time>=c.end)low=mid+1;else return c;}return undefined;
}
function captionPage(page:unknown):string[] {
  if(!Array.isArray(page)||!page.length||page.length>2||page.some(line=>typeof line!=='string'||line.length>1000))throw new Error('La distribución del subtítulo no es válida.');return [...page];
}
function captionEntry(e:CaptionLines,cue:CaptionCue):CaptionLines {
  if(!e||e.id!==cue.id||!Array.isArray(e.pages)||!e.pages.length||e.pages.length>100)throw new Error('La distribución del subtítulo no es válida.');
  const pages=e.pages.map(captionPage);if(captionText(pages.flat().join(' ')).replace(/ /g,'')!==cue.text.replace(/ /g,''))throw new Error('El texto del subtítulo cambió. Vuelve a exportar.');
  if(e.widths!==undefined&&(!Array.isArray(e.widths)||e.widths.length!==pages.length||e.widths.some((row,i)=>!Array.isArray(row)||row.length!==pages[i].length||row.some(n=>!Number.isFinite(n)||n<0||n>32768))))throw new Error('Las medidas del subtítulo no son válidas.');
  if(e.wordWidths!==undefined&&(!Array.isArray(e.wordWidths)||e.wordWidths.length!==cue.text.split(' ').length||e.wordWidths.some(n=>!Number.isFinite(n)||n<0||n>32768)))throw new Error('Las medidas de palabras no son válidas.');if(e.revealWidths!==undefined){const frames=progressivePages(cue,pages);if(!Array.isArray(e.revealWidths)||e.revealWidths.length!==frames.length||e.revealWidths.some((row,i)=>!Array.isArray(row)||row.length!==frames[i].lines.length||row.some(n=>!Number.isFinite(n)||n<0||n>32768)))throw new Error('Las medidas del texto visible no son válidas.');}return {id:e.id,pages,...(e.revealWidths?{revealWidths:e.revealWidths}:{}),...(e.wordWidths?{wordWidths:e.wordWidths}:{}),...(e.widths?{widths:e.widths}:{})};
}
export function validateCaptionPlan(input:unknown,doc:CaptionDocument):CaptionPlan {
  const p=input as CaptionPlan;if(!p||p.revision!==doc.revision||!Array.isArray(p.entries)||p.entries.length!==doc.cues.length)throw new Error('Los subtítulos cambiaron. Vuelve a exportar.');return {revision:p.revision,entries:p.entries.map((e,i)=>captionEntry(e,doc.cues[i]))};
}
export function captionColor(format:EditorFormat){
  const style=captionAppearance(format);if(style.color!=='auto')return style.color;
  if(!isPresentation(format)&&!style.background)return '#ffffff';
  const bg=format.horizontal?.background||presetBackground('aula'),luminance=bg.colors.reduce((sum,color)=>sum+parseInt(color.slice(1,3),16)*.2126+parseInt(color.slice(3,5),16)*.7152+parseInt(color.slice(5,7),16)*.0722,0)/2;
  const ink=style.background?(parseInt(style.backgroundColor.slice(1,3),16)*.2126+parseInt(style.backgroundColor.slice(3,5),16)*.7152+parseInt(style.backgroundColor.slice(5,7),16)*.0722)*style.opacity+luminance*(1-style.opacity):luminance;return ink>145?'#202832':'#ffffff';
}

export function captionOutline(format:EditorFormat,width:number){
  const scale=width/(format.output==='horizontal'||format.output==='original'?1920:1080);
  if(!isPresentation(format))return Math.max(captionAppearance(format).outline,captionAppearance(format).shadow?1:0)*scale;
  if(format.captionStyle)return captionAppearance(format).outline*scale;
  const luminance=(color:string)=>parseInt(color.slice(1,3),16)*.2126+parseInt(color.slice(3,5),16)*.7152+parseInt(color.slice(5,7),16)*.0722;
  const colors=(format.horizontal?.background||presetBackground('aula')).colors;return Math.abs(luminance(colors[0])-luminance(colors[1]))>110?width*1.3/1920:0;
}
