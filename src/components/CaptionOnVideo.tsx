import {useEffect,useRef,useState,type RefObject} from 'react';
import {captionAt,captionText,captionZone,captionAppearance,type CaptionDocument} from '../../shared/captions';
import {progressivePages} from '../../shared/caption-words';
import {captionPlan} from '../services/caption-render';
import type {EditorFormat,Point} from '../../shared/reframe';
import {captionTextBox} from '../../shared/caption-geometry';

interface Props {canvas:RefObject<HTMLCanvasElement|null>;document:CaptionDocument;format:EditorFormat;time:number;paused:boolean;edit:(id:string,text:string)=>void;flush:()=>Promise<unknown>;move:(point:Point|null,commit:boolean)=>void}
interface Draft {id:string;text:string}
interface Drag {x:number;y:number;center:Point;point:Point;moved:boolean}
export function CaptionOnVideo(p:Props){
  const [bounds,setBounds]=useState({left:0,top:0,width:0,height:0}),[draft,setDraft]=useState<Draft|null>(null),[message,setMessage]=useState(''),[dragging,setDragging]=useState(false);
  const field=useRef<HTMLTextAreaElement>(null),pending=useRef<Draft|null>(null),pointer=useRef<Drag|null>(null),suppressClick=useRef(false);pending.current=draft;
  const cue=captionAt(p.document.cues,p.time),entry=cue?captionPlan(p.document,p.format,p.canvas.current?.width||1920).entries.find(e=>e.id===cue.id):null;
  const frame=cue&&entry?progressivePages(cue,entry.pages,captionAppearance(p.format).reveal==='word').find(f=>p.time>=f.start&&p.time<f.end):null;
  useEffect(()=>{const canvas=p.canvas.current;if(!canvas)return;const update=()=>{const r=canvas.getBoundingClientRect(),parent=canvas.parentElement!.getBoundingClientRect();setBounds({left:r.left-parent.left,top:r.top-parent.top,width:r.width,height:r.height});};const observer=new ResizeObserver(update);observer.observe(canvas);if(canvas.parentElement)observer.observe(canvas.parentElement);document.addEventListener('fullscreenchange',update);update();return()=>{observer.disconnect();document.removeEventListener('fullscreenchange',update);};},[p.canvas]);
  useEffect(()=>{if(draft)field.current?.focus();},[draft?.id]);
  useEffect(()=>{setDraft(null);setMessage('');},[cue?.id,p.paused,p.format.output,p.format.horizontal?.position]);
  if(!p.paused||!cue||!frame||!bounds.width)return null;
  function begin(){if(!cue||!frame)return;setMessage('');setDraft({id:cue.id,text:cue.text});}
  function commit(){const value=pending.current;if(!value)return;try{const text=captionText(value.text);if(!text)throw new Error('Escribe al menos una palabra.');pending.current=null;p.edit(value.id,text);setDraft(null);void p.flush().catch(()=>{});}catch(error){setMessage((error as Error).message);field.current?.focus();}}
  const canvas=p.canvas.current;if(!canvas)return null;const zone=captionZone(p.format,canvas.width),scale=bounds.width/canvas.width,measure=document.createElement('canvas').getContext('2d')!;measure.font=`${captionAppearance(p.format).weight} ${zone.fontSize}px "Noto Sans"`;
  const box=captionTextBox(zone,zone.y+(zone.height-frame.lines.length*zone.lineHeight)/2,frame.fullLines.map(l=>measure.measureText(l).width),frame.lines.map(l=>measure.measureText(l).width),zone.fontSize*1.3);
  const hit=box?{left:(box.x-zone.x)*scale-4,top:(box.y-zone.y)*scale-3,width:box.width*scale+8,height:box.height*scale+6,right:'auto',bottom:'auto'}:undefined;
  const top=bounds.top+zone.y*scale,style={left:bounds.left+zone.x*scale,top:draft?Math.max(bounds.top,Math.min(top,bounds.top+bounds.height-160)):top,width:zone.width*scale,minHeight:Math.max(36,zone.height*scale),fontSize:Math.max(12,zone.fontSize*scale)};
  function cancelDrag(){if(!pointer.current)return;pointer.current=null;suppressClick.current=true;setDragging(false);p.move(null,false);}
  return <div className={`caption-on-video ${draft?'is-editing':''} ${dragging?'is-dragging':''}`} style={style} onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape')cancelDrag();}}>
    {!draft?box&&<button className="caption-hit" style={hit} type="button" aria-label="Editar subtítulo en el video" title="Arrastra para mover · Haz clic para editar" onPointerDown={e=>{if(e.button!==0)return;const center={x:(zone.x+zone.width/2)/canvas.width,y:(zone.y+zone.height/2)/zone.frameHeight};pointer.current={x:e.clientX,y:e.clientY,center,point:center,moved:false};suppressClick.current=false;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const drag=pointer.current;if(!drag)return;drag.moved ||= Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5;if(!drag.moved)return;drag.point={x:drag.center.x+(e.clientX-drag.x)/bounds.width,y:drag.center.y+(e.clientY-drag.y)/bounds.height};setDragging(true);p.move(drag.point,false);}} onPointerUp={()=>{const drag=pointer.current;if(!drag)return;pointer.current=null;setDragging(false);suppressClick.current=drag.moved;if(drag.moved)p.move(drag.point,true);}} onLostPointerCapture={cancelDrag} onPointerCancel={cancelDrag} onClick={e=>{if(e.detail===0||!suppressClick.current)begin();suppressClick.current=false;}}/>:<><textarea ref={field} aria-label="Texto del subtítulo en el video" value={draft.text} maxLength={1000} rows={3} onChange={e=>setDraft({...draft,text:e.target.value})} onBlur={commit} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){e.preventDefault();pending.current=null;setDraft(null);}if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();commit();}}}/><div className="caption-inline-actions" onMouseDown={e=>e.preventDefault()}><span>Enter: guardar · Esc: cancelar</span></div>{message&&<small role="alert">{message}</small>}</>}
  </div>;
}
