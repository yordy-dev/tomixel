export interface CaptionTextBox {x:number;y:number;width:number;height:number}
/** Enclose only revealed glyphs; the stable line anchors still use the full line. */
export function captionTextBox(zone:{x:number;width:number;lineHeight:number},y:number,fullWidths:number[],visibleWidths:number[],height=zone.lineHeight):CaptionTextBox|null{
  const lines=visibleWidths.map((width,i)=>({x:zone.x+(zone.width-fullWidths[i])/2,y:y+i*zone.lineHeight,width})).filter(l=>l.width>0);
  if(!lines.length)return null;const left=Math.min(...lines.map(l=>l.x)),right=Math.max(...lines.map(l=>l.x+l.width)),top=lines[0].y,bottom=lines.at(-1)!.y+height;
  return {x:left,y:top,width:right-left,height:bottom-top};
}
