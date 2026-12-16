import {useEffect,useRef,useState,type RefObject} from 'react';
import {captionAt,captionText,captionZone,type CaptionDocument} from '../../shared/captions';
import {captionWords,progressivePages} from '../../shared/caption-words';
import {captionPlan} from '../services/caption-render';
import type {EditorFormat} from '../../shared/reframe';

interface Props {canvas:RefObject<HTMLCanvasElement|null>;document:CaptionDocument;format:EditorFormat;time:number;paused:boolean;edit:(id:string,text:string)=>void;flush:()=>Promise<unknown>}
interface Draft {id:string;text:string;original:string;from:number;count:number;full:boolean}
export function CaptionOnVideo(p:Props){
  const [bounds,setBounds]=useState({left:0,top:0,width:0,height:0,font:14,bottom:0}),[draft,setDraft]=useState<Draft|null>(null),[message,setMessage]=useState('');
  const field=useRef<HTMLTextAreaElement>(null),pending=useRef<Draft|null>(null);pending.current=draft;
  const cue=captionAt(p.document.cues,p.time),entry=cue?captionPlan(p.document,p.format,p.canvas.current?.width||1920).entries.find(e=>e.id===cue.id):null;
  const frame=cue&&entry?progressivePages(cue,entry.pages).find(f=>p.time>=f.start&&p.time<f.end):null;
  useEffect(()=>{const canvas=p.canvas.current;if(!canvas)return;const update=()=>{const r=canvas.getBoundingClientRect(),parent=canvas.parentElement!.getBoundingClientRect(),z=captionZone(p.format,canvas.width),scale=r.width/canvas.width;setBounds({left:r.left-parent.left+z.x*scale,top:r.top-parent.top+z.y*scale,width:z.width*scale,height:z.height*scale,font:z.fontSize*scale,bottom:r.bottom-parent.top});};const observer=new ResizeObserver(update);observer.observe(canvas);if(canvas.parentElement)observer.observe(canvas.parentElement);document.addEventListener('fullscreenchange',update);update();return()=>{observer.disconnect();document.removeEventListener('fullscreenchange',update);};},[p.format,p.canvas]);
  useEffect(()=>{if(draft)field.current?.focus();},[draft?.id,draft?.full]);
  useEffect(()=>{setDraft(null);setMessage('');},[cue?.id,p.paused,p.format.horizontal?.position]);
  if(!p.paused||!cue||!frame||!bounds.width)return null;
  function begin(){if(!cue||!frame)return;setMessage('');setDraft({id:cue.id,text:captionWords(cue).slice(frame.from,frame.count).map(w=>w.text).join(' '),original:cue.text,from:frame.from,count:frame.count,full:false});}
  function commit(){const value=pending.current;if(!value)return;try{const text=captionText(value.text);if(!text)throw new Error('Escribe al menos una palabra.');const words=value.original.split(' '),next=value.full?text:[...words.slice(0,value.from),text,...words.slice(value.count)].join(' ');captionText(next);pending.current=null;p.edit(value.id,next);setDraft(null);void p.flush().catch(()=>{});}catch(error){setMessage((error as Error).message);field.current?.focus();}}
  const style={left:bounds.left,top:draft?Math.max(0,Math.min(bounds.top,bounds.bottom-160)):bounds.top,width:bounds.width,minHeight:Math.max(36,bounds.height),fontSize:Math.max(12,bounds.font)};
  return <div className={`caption-on-video ${draft?'is-editing':''}`} style={style} onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    {!draft?<button className="caption-hit" type="button" aria-label="Editar subtítulo en el video" title="Haz clic para editar el texto" onClick={begin}/>:<><textarea ref={field} aria-label="Texto del subtítulo en el video" value={draft.text} maxLength={1000} rows={draft.full?3:2} onChange={e=>setDraft({...draft,text:e.target.value})} onBlur={commit} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){e.preventDefault();pending.current=null;setDraft(null);}if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();commit();}}}/><div className="caption-inline-actions" onMouseDown={e=>e.preventDefault()}>{!draft.full&&<button type="button" onClick={()=>setDraft({...draft,full:true,text:captionWords(cue).slice(0,draft.from).map(w=>w.text).concat(draft.text,...captionWords(cue).slice(draft.count).map(w=>w.text)).join(' ')})}>Frase completa</button>}<span>Enter: guardar · Esc: cancelar</span></div>{message&&<small role="alert">{message}</small>}</>}
  </div>;
}
