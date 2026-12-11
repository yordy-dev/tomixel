import { fillRect, formatLayout,frameSegments, framingAt, verticalSize, type EditorFormat, type ReframeSources } from '../../shared/reframe';
import type { CutRange } from '../../shared/types';

const number = (v: number) => Number(v.toFixed(6)).toString();
const sampling=':flags=lanczos+accurate_rnd+full_chroma_int';
export function cropCommands(meta: ReframeSources, edit: EditorFormat, outputWidth: number) {
  const size = formatLayout(edit,outputWidth).screen, sw = Math.round(meta.screen.width*meta.crop.width), sh = Math.round(meta.screen.height*meta.crop.height);
  const rect = fillRect(sw,sh,size.width,size.height,{x:.5,y:.5}), times = new Set([0,meta.duration]);
  meta.cursor.forEach(p => times.add(Math.min(meta.duration,p.time)));
  frameSegments(edit,meta.duration).forEach(r => { times.add(r.start); times.add(r.end); for(let i=1;i<=11;i++) times.add(Math.min(r.end,r.start+.35*i/11)); });
  const sorted = [...times].sort((a,b)=>a-b), lines: string[] = [];
  let stationary = false, previousFit = -1;
  for(let i=0;i<sorted.length-1;i++) {
    const start=sorted[i],end=sorted[i+1];if(end-start<.000001)continue;
    const a=exportFramingAt(edit,meta,start),b=exportFramingAt(edit,meta,end);
    const dx=(b.x-a.x)*sw/(end-start),dy=(b.y-a.y)*sh/(end-start),still=Math.abs(dx)+Math.abs(dy)<.000001;
    if(still&&stationary&&Math.abs(a.fit-previousFit)<.000001)continue;
    const x=`${number(a.x*sw-rect.width/2)}+(${number(dx)})*(t-${number(start)})`,y=`${number(a.y*sh-rect.height/2)}+(${number(dy)})*(t-${number(start)})`;
    lines.push(`${number(start)} crop@view x '${x}', crop@view y '${y}', blend@layout all_opacity ${number(1-a.fit)};`);stationary=still;previousFit=a.fit;
  }
  return lines.join('\n') || '0 crop@view x (in_w-out_w)/2;';
}
export function verticalGraph(meta: ReframeSources, edit: EditorFormat, width: number, segments: CutRange[], audio: boolean, audioFilter: string) {
  const size=verticalSize(width,edit.cameraShare),fps=Math.min(60,Math.max(1,meta.fps||30));
  const sw=Math.round(meta.screen.width*meta.crop.width),sh=Math.round(meta.screen.height*meta.crop.height),sx=Math.round(meta.screen.width*meta.crop.x),sy=Math.round(meta.screen.height*meta.crop.y);
  const r=fillRect(sw,sh,size.width,size.screenHeight,{x:.5,y:.5}),end=number(meta.duration),opacity=1-framingAt(edit,meta.cursor,0,meta.duration).fit;
  const filters=[
    `[1:v]setpts=PTS-STARTPTS,fps=${fps},tpad=stop_mode=clone:stop_duration=${end},trim=duration=${end},crop=${sw}:${sh}:${sx}:${sy}:exact=1,split=2[sfill][sfit]`,
    `[sfill]sendcmd=f=cursor.cmd,crop@view=${number(r.width)}:${number(r.height)}:exact=1,scale=${size.width}:${size.screenHeight}${sampling},setsar=1[fill]`,
    `[sfit]scale=${size.width}:${size.screenHeight}:force_original_aspect_ratio=decrease:force_divisible_by=2${sampling},pad=${size.width}:${size.screenHeight}:(ow-iw)/2:(oh-ih)/2:color=0x171a1f,setsar=1[fit]`,
    `[fill][fit]blend@layout=all_mode=normal:all_opacity=${opacity}:shortest=1[screen]`,
    `[2:v]setpts=PTS-STARTPTS,fps=${fps},tpad=stop_mode=clone:stop_duration=${end},trim=duration=${end},${meta.mirror?'hflip,':''}scale=${size.width}:${size.cameraHeight}:force_original_aspect_ratio=increase${sampling},crop=${size.width}:${size.cameraHeight},setsar=1[camera]`,
    '[camera][screen]vstack=shortest=1[vertical]'
  ];
  return trimComposition(filters,segments,audio,audioFilter);
}
export function exportFramingAt(edit:EditorFormat,meta:ReframeSources,time:number) { return edit.output==='horizontal'?{x:.5,y:.5,fit:1}:framingAt(edit,meta.cursor,time,meta.duration); }
export function trimComposition(filters: string[],segments: CutRange[],audio: boolean,audioFilter: string) {
  const count=segments.length;
  if(count===1)filters.push('[vertical]null[vin0]');else filters.push(`[vertical]split=${count}${segments.map((_,i)=>`[vin${i}]`).join('')}`);
  for(const [i,s] of segments.entries()){
    const trim=`start=${number(s.start)}:end=${number(s.end)}`;
    filters.push(`[vin${i}]trim=${trim},setpts=PTS-STARTPTS[v${i}]`);
    if(audio)filters.push(`[0:a:0]atrim=${trim},asetpts=PTS-STARTPTS[a${i}]`);
  }
  filters.push(`${segments.map((_,i)=>`[v${i}]${audio?`[a${i}]`:''}`).join('')}concat=n=${count}:v=1:a=${audio?1:0}[vout]${audio?'[amix]':''}`);
  if(audio)filters.push(`[amix]${audioFilter||'anull'}[aout]`);
  return filters.join(';\n');
}
