import type {CaptionCue} from './captions';
export interface CaptionWord {text:string;start:number;end:number}
const split=(text:string)=>text.trim().split(/\s+/).filter(Boolean);
function distribute(text:string[],start:number,end:number):CaptionWord[]{let at=start;const total=text.reduce((n,w)=>n+w.length,0);return text.map((word,i)=>{const from=at;at=i===text.length-1?end:at+(end-start)*word.length/total;return {text:word,start:from,end:at};});}
export function captionWords(cue:CaptionCue):CaptionWord[]{return cue.words||distribute(split(cue.text),cue.start,cue.end);}
export function tokenWords(input:unknown,offset:number,end:number):CaptionWord[]{
  if(!Array.isArray(input))return [];const words:CaptionWord[]=[];
  const tokens=input.filter(token=>typeof token?.text==='string'&&!/^\[.*\]$/.test(token.text));
  for(const [index,token] of tokens.entries()){if(!Number.isFinite(token.offsets?.from)||!Number.isFinite(token.offsets?.to))continue;
    const dtw=Number.isFinite(token.t_dtw)&&token.t_dtw>=0,next=tokens[index+1],from=dtw?token.t_dtw/100:token.offsets.from/1000,until=dtw?(next?.t_dtw>=token.t_dtw?next.t_dtw/100:from+.1):token.offsets.to/1000;
    const text=token.text,start=Math.min(end,Math.max(offset,offset+from)),to=Math.min(end,Math.max(start,offset+until)),last=words.at(-1);
    if(!text.trim())continue;if(last&&!/^\s/.test(text)){last.text+=text.trim();last.end=Math.max(last.end,to);}else words.push({text:text.trim(),start:Math.max(last?.end??offset,start),end:Math.max(last?.end??offset,to)});
  }return words;
}
export function retimeCaption(cue:CaptionCue,text:string):CaptionCue{
  const next=split(text),old=captionWords(cue);let first=0,last=0;
  while(first<Math.min(next.length,old.length)&&next[first]===old[first].text)first++;
  while(last<Math.min(next.length-first,old.length-first)&&next[next.length-1-last]===old[old.length-1-last].text)last++;
  const start=old[first]?.start??old.at(-1)?.end??cue.start,end=last?old[old.length-last].start:cue.end;
  const words=[...old.slice(0,first),...distribute(next.slice(first,next.length-last),Math.min(start,end),end),...(last?old.slice(-last):[])];return {...cue,text:next.join(' '),words};
}
export interface CaptionFrame {start:number;end:number;lines:string[];fullLines:string[];from:number;count:number}
export function progressivePages(cue:CaptionCue,pages:string[][],oneWord=false):CaptionFrame[]{
  if(oneWord){const words=captionWords(cue);return words.map((w,i)=>({start:w.start,end:words[i+1]?.start??cue.end,lines:[w.text],fullLines:[w.text],from:i,count:i+1})).filter(f=>f.end>f.start);}
  const words=captionWords(cue),ends:number[]=[];let length=0;for(const w of words){length+=w.text.length;ends.push(length);}let offset=0;const frames:CaptionFrame[]=[];
  for(const fullLines of pages){const size=fullLines.join('').replace(/\s/g,'').length,from=ends.findIndex(n=>n>offset),to=ends.findIndex(n=>n>=offset+size);if(from<0)continue;
    for(let i=from;i<=(to<0?words.length-1:to);i++){let remaining=ends[i]-offset;const lines=fullLines.map(line=>{let result='';for(const c of line){if(c===' '){if(remaining>0)result+=c;}else if(remaining-->0)result+=c;}return result.trimEnd();});
      frames.push({start:words[i].start,end:cue.end,lines,fullLines,from,count:i+1});
    }offset+=size;
  }
  frames.forEach((f,i)=>f.end=frames[i+1]?.start??cue.end);return frames.filter(f=>f.end>f.start);
}
