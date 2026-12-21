import { useEffect, useMemo, useRef, useState } from 'react';
import { Undo2, X } from 'lucide-react';
import { activeFraming,withFraming,frameNames, frameSegments, type FrameRange } from '../../shared/reframe';
import { FramingSelection, type FrameSelection, type FramingContext } from '../services/framing-selection';
import { ModeChoices } from './FormatEditor';
import { useFrameUpdate } from './useFrameUpdate';

const clock = (t: number) => `${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(2).padStart(5,'0')}`;
function FramePart({ part,index,total,disabled,choose }: {part: FrameRange;index:number;total:number;disabled:boolean;choose:()=>void}) {
  return <button type="button" disabled={disabled} className={`framing-segment ${part.id.startsWith('base-')?'':'custom'}`} data-frame-index={index} aria-label={`${frameNames[part.mode]} de ${clock(part.start)} a ${clock(part.end)}`} style={{left:`${part.start/total*100}%`,width:`${(part.end-part.start)/total*100}%`}} onClick={e=>{if(e.detail===0)choose();}}><span>{frameNames[part.mode]}</span></button>;
}
function Handles({selection,total,controller}:{selection:FrameSelection;total:number;controller:FramingSelection}) {
  return <div className="framing-selection" style={{left:`${selection.start/total*100}%`,width:`${(selection.end-selection.start)/total*100}%`}}>{(['start','end'] as const).map(edge=><button key={edge} type="button" className={`framing-handle ${edge}`} data-frame-edge={edge} aria-label={edge==='start'?'Inicio del encuadre':'Final del encuadre'} onKeyDown={e=>controller.key(edge,e)} />)}</div>;
}
function finishTimeInput(event: React.FocusEvent<HTMLInputElement>,edge: 'start' | 'end',selection: FrameSelection,controller: FramingSelection) {
  const raw=event.currentTarget.value;
  if(raw.trim()&&Number.isFinite(Number(raw)))controller.adjust(edge,Number(raw));else event.currentTarget.value=selection[edge].toFixed(3);
}
function timeInputKey(event: React.KeyboardEvent<HTMLInputElement>,value: number) {
  if(event.key==='Enter')event.currentTarget.blur();
  if(event.key==='Escape'){event.currentTarget.value=value.toFixed(3);event.currentTarget.blur();}
}
function ExactTimes({selection,frame,total,controller}:{selection:FrameSelection;frame:number;total:number;controller:FramingSelection}) {
  return <details><summary>Precisar tiempos</summary><div className="framing-times">{(['start','end'] as const).map(edge=><label key={edge}>{edge==='start'?'Inicio (s)':'Final (s)'}<input key={`${edge}-${selection[edge]}`} type="number" min={edge==='start'?0:selection.start+frame} max={edge==='start'?selection.end-frame:total} step={frame} defaultValue={Number(selection[edge].toFixed(3))} onBlur={e=>finishTimeInput(e,edge,selection,controller)} onKeyDown={e=>timeInputKey(e,selection[edge])} /></label>)}</div></details>;
}
function SelectionMenu({selection,props,controller}:{selection:FrameSelection;props:FramingContext;controller:FramingSelection}) {
  function remove() { props.change(withFraming(props.value,{ranges:activeFraming(props.value).ranges.filter(r=>r.id!==selection.id)}));controller.clear(); }
  return <div className="framing-context"><div><strong>{clock(selection.start)} – {clock(selection.end)}</strong><button className="icon-button" aria-label="Cerrar selección de encuadre" onClick={()=>controller.clear()}><X size={15}/></button></div><ModeChoices active={selection.mode} disabled={props.disabled} tracking={props.cursor.length>0} choose={mode=>controller.apply(mode)} />{selection.id&&<button className="text-button" disabled={props.disabled} onClick={remove}>Quitar</button>}<ExactTimes selection={selection} frame={props.frame} total={props.total} controller={controller}/></div>;
}
export function FramingTimeline(props: FramingContext & {undo:()=>void;canUndo:boolean;videoSelected:boolean}) {
  const latest=useRef<FramingContext>(props);latest.current=props;
  const [selection,select]=useState<FrameSelection|null>(null),[controller]=useState(()=>new FramingSelection(()=>latest.current,select));
  const motion = useFrameUpdate<number>(x => controller.move(x));
  const parts=useMemo(()=>frameSegments(props.value,props.total),[props.value,props.total]);
  useEffect(()=>{if(props.videoSelected)controller.clear();},[props.videoSelected,controller]);
  return <div className="framing-editor" aria-label="Encuadre por tramos"><div className="framing-heading"><span>Encuadre <small>Arrastra para elegir un tramo</small></span><button className="text-button" disabled={!props.canUndo||props.disabled} onClick={()=>{props.undo();controller.clear();}}><Undo2 size={14}/>Deshacer encuadre</button></div>
    <div className="framing-lane" onPointerDown={e=>controller.down(e)} onPointerMove={e=>{if(e.buttons&1)motion.schedule(e.clientX);}} onPointerUp={e=>{motion.flush();controller.end(e);}} onPointerCancel={e=>{motion.cancel();controller.end(e);}}>
      {parts.map((part,index)=><FramePart key={`${part.id}-${part.start}`} part={part} index={index} total={props.total} disabled={props.disabled} choose={()=>controller.choose(part)}/>)}
      {selection&&<Handles selection={selection} total={props.total} controller={controller}/>}<b className="playhead" style={{left:`${props.time/props.total*100}%`}}/>
    </div>{selection&&selection.end-selection.start>=props.frame*.9&&<SelectionMenu selection={selection} props={props} controller={controller}/>}</div>;
}
