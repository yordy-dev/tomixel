import type {EditorFormat,Point} from './reframe';
export type CaptionOutput='horizontal'|'vertical'|'portrait'|'square';
export type CaptionPositions=Partial<Record<CaptionOutput,Point>>;
export const supportsCaptions=(format:EditorFormat):format is EditorFormat&{output:CaptionOutput}=>format.output!=='original';
export function normalizeCaptionPositions(input:unknown):CaptionPositions {
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('La ubicación de los subtítulos no es válida.');
  const positions:CaptionPositions={};
  for(const [output,value] of Object.entries(input)){
    const point=value as Point;
    if(!['horizontal','vertical','portrait','square'].includes(output)||!point||![point.x,point.y].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1))throw new Error('La ubicación de los subtítulos no es válida.');
    positions[output as CaptionOutput]={x:point.x,y:point.y};
  }
  return positions;
}
export function withCaptionPosition(format:EditorFormat,point:Point|null,output=supportsCaptions(format)?format.output:undefined):EditorFormat {
  if(!output)return format;
  const positions={...format.captionPositions};
  if(point)positions[output]={x:Math.max(0,Math.min(1,point.x)),y:Math.max(0,Math.min(1,point.y))};else delete positions[output];
  return {...format,captionPositions:positions};
}
