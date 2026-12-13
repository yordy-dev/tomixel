import {useEffect,useId,useRef,useState,type KeyboardEvent,type RefObject} from 'react';
import {Check,ChevronDown} from 'lucide-react';
import {outputNames,outputRatios,type PresentationOutput} from '../../shared/presentation';

type Output=Exclude<PresentationOutput,'original'>;
const outputs:Output[]=['horizontal','vertical','portrait','square'];
const descriptions:Record<Output,string>={horizontal:'Pantalla completa',vertical:'Videos verticales',portrait:'Publicaciones en retrato',square:'Publicaciones cuadradas'};
function Shape({output}:{output:Output}){const ratio=outputRatios[output];return <span className="output-symbol" aria-hidden="true"><i style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}}/></span>;}
type KeyControls={expanded:boolean;active:Output;value:Output;allowed:Output[];choose:(next:Output)=>void;close:()=>void;highlight:(next:Output)=>void};
function selectorKey(event:KeyboardEvent<HTMLButtonElement>,controls:KeyControls){
  const {expanded,active,value,allowed,choose,close,highlight}=controls;
  if(event.key==='Escape'){event.preventDefault();close();return;}
  if(event.key==='Tab'){close();return;}
  if(expanded&&['Enter',' '].includes(event.key)){event.preventDefault();choose(active);return;}
  const index=allowed.indexOf(expanded?active:value),next={ArrowDown:(index+1)%allowed.length,ArrowUp:(index+allowed.length-1)%allowed.length,Home:0,End:allowed.length-1}[event.key];
  if(next!==undefined){event.preventDefault();highlight(allowed[next]);}
}
function OutputOption({output,id,selected,active,enabled,highlight,choose}:{output:Output;id:string;selected:boolean;active:boolean;enabled:boolean;highlight:()=>void;choose:()=>void}){
  return <button id={id} role="option" aria-label={`${outputNames[output]} ${outputRatios[output].join(':')}`} aria-selected={selected} aria-disabled={!enabled} disabled={!enabled} tabIndex={-1} data-active={active} onPointerDown={event=>event.preventDefault()} onPointerMove={highlight} onClick={choose}><Shape output={output}/><span><strong>{outputNames[output]}</strong><small>{descriptions[output]}</small></span><em>{outputRatios[output].join(':')}</em>{selected&&<Check size={16}/>}</button>;
}
function useOutsideDismiss(expanded:boolean,root:RefObject<HTMLDivElement|null>,setOpen:(open:boolean)=>void){
  useEffect(()=>{if(!expanded)return;const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[expanded,root,setOpen]);
}

export function OutputSelector({value,available,disabled,change}:{value:Output;available:boolean;disabled:boolean;change:(next:Output)=>void}){
  const id=useId(),root=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null),[open,setOpen]=useState(false),[active,setActive]=useState(value);
  const expanded=open&&!disabled,allowed=available?outputs:outputs.slice(0,1);
  useOutsideDismiss(expanded,root,setOpen);
  useEffect(()=>{if(expanded)document.getElementById(`${id}-${active}`)?.scrollIntoView({block:'nearest'});},[expanded,active,id]);
  function choose(next:Output){if(!allowed.includes(next))return;change(next);setOpen(false);button.current?.focus();}
  function highlight(next:Output){setActive(next);setOpen(true);}
  return <div className="format-output-select" ref={root}>
    <button ref={button} className="output-trigger" role="combobox" aria-label="Formato de salida" aria-expanded={expanded} aria-controls={id} aria-haspopup="listbox" aria-activedescendant={expanded?`${id}-${active}`:undefined} disabled={disabled} onClick={()=>{setActive(value);setOpen(!expanded);}} onKeyDown={event=>selectorKey(event,{expanded,active,value,allowed,choose,close:()=>setOpen(false),highlight})}><Shape output={value}/><span>{outputNames[value]}</span><small>{outputRatios[value].join(':')}</small><ChevronDown size={16}/></button>
    {expanded&&<div className="output-options" id={id} role="listbox" aria-label="Formatos">{outputs.map(output=><OutputOption key={output} output={output} id={`${id}-${output}`} selected={value===output} active={active===output} enabled={allowed.includes(output)} highlight={()=>setActive(output)} choose={()=>choose(output)}/>)}</div>}
  </div>;
}
