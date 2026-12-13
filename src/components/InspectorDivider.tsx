import {useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from 'react';
import {formatInspectorGap,formatInspectorWidth,inspectorWidth} from '../../shared/window-positions';

const storageKey='tomixel.editor.inspectorWidth';
function storedWidth(){try{const value=localStorage.getItem(storageKey);return value===null?formatInspectorWidth:inspectorWidth(Number(value));}catch{return formatInspectorWidth;}}
function persist(width:number){try{localStorage.setItem(storageKey,String(width));}catch{/* Cosmetic preference only. */}}

export function useInspectorWidth(){
  const workspace=useRef<HTMLDivElement>(null),[requested,setRequested]=useState(storedWidth),[available,setAvailable]=useState(Infinity);
  useEffect(()=>{const element=workspace.current;if(!element)return;const observer=new ResizeObserver(([entry])=>setAvailable(entry.contentRect.width));observer.observe(element);return()=>observer.disconnect();},[]);
  const width=inspectorWidth(requested,available);
  return {workspace,width,resize:(next:number,save=false)=>{const value=inspectorWidth(next,available);setRequested(value);if(save)persist(value);},style:{'--inspector-width':`${width}px`,'--inspector-gap':`${formatInspectorGap}px`} as CSSProperties};
}

export function InspectorDivider({width,resize}:{width:number;resize:(next:number,save?:boolean)=>void}){
  const drag=useRef<{x:number;width:number;id:number}|null>(null);
  function cancel(element:HTMLButtonElement){const start=drag.current;if(!start)return;drag.current=null;resize(start.width);if(element.hasPointerCapture(start.id))element.releasePointerCapture(start.id);}
  function start(event:PointerEvent<HTMLButtonElement>){if(event.button!==0)return;drag.current={x:event.clientX,width,id:event.pointerId};event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.focus();}
  function move(event:PointerEvent<HTMLButtonElement>){const previous=drag.current;if(previous)resize(previous.width+previous.x-event.clientX);}
  function finish(event:PointerEvent<HTMLButtonElement>){if(!drag.current)return;drag.current=null;resize(width,true);event.currentTarget.releasePointerCapture(event.pointerId);}
  function key(event:KeyboardEvent<HTMLButtonElement>){
    if(event.key==='Escape'){cancel(event.currentTarget);return;}
    const choices:Record<string,number>={ArrowLeft:width+10,ArrowRight:width-10,Home:300,End:440},next=choices[event.key];
    if(next!==undefined){event.preventDefault();resize(next,true);}
  }
  return <button className="inspector-divider" role="separator" aria-label="Ancho de Formato" aria-orientation="vertical" aria-valuemin={300} aria-valuemax={440} aria-valuenow={width} aria-controls="editor-format-panel" title="Arrastra para ajustar Formato" onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={event=>cancel(event.currentTarget)} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={key}><span/></button>;
}
