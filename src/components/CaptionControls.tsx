import {CaptionStyles} from './CaptionStyles';
import type {CaptionStyle} from '../../shared/caption-style';
import {useEffect,useRef} from 'react';
import type {CaptionDocument,CaptionState} from '../../shared/captions';
interface Props {moved?:boolean;resetPosition?:()=>void;style:CaptionStyle;changeStyle:(style:CaptionStyle)=>void;active:boolean;toggle:()=>void;state:CaptionState;document:CaptionDocument|null;saving:boolean;saveError:string;edit:(id:string,text:string)=>void;remove:(id:string)=>void;flush:()=>Promise<unknown>;retry:()=>Promise<void>;seek:(time:number)=>void}
export const captionSummary=(state:CaptionState,active:boolean)=>!active?'Ocultos':({idle:'Automáticos',downloading:'Descargando…',transcribing:'Generando…',ready:'Listos',empty:'Sin voz',error:'Reintentar',paused:'En pausa'}[state.phase]);
export function CaptionControls(p:Props){
  const working=['downloading','transcribing'].includes(p.state.phase)||p.state.phase==='idle'&&!p.document;
  return <div className="caption-controls">
    <div className="caption-toggle"><span>Subtítulos automáticos</span><button type="button" role="switch" aria-label="Mostrar subtítulos" aria-checked={p.active} onClick={p.toggle}>{p.active?'Activados':'Ocultos'}</button></div>
    {p.active&&<>{p.state.phase!=='ready'&&<p role="status" className="caption-status">{p.state.message||'Preparando subtítulos…'}</p>}{working&&p.state.percent!==undefined&&<progress aria-label="Progreso de subtítulos" max={100} value={p.state.percent}/>}
      {p.state.source==='mixed'&&<p className="caption-note">Esta toma usa el audio del video: puede incluir voces del sistema.</p>}
      {((!p.document&&['error','paused'].includes(p.state.phase))||p.state.phase==='empty')&&<button className="secondary" onClick={()=>void p.retry()}>Reintentar</button>}
      <CaptionStyles value={p.style} change={p.changeStyle}/>
      {p.moved&&<button className="text-button" onClick={p.resetPosition}>Restablecer ubicación</button>}
      {!!p.document?.cues.length&&<button className="text-button caption-recognize" disabled={working} title="Reemplazar los subtítulos de esta toma con un nuevo reconocimiento" onClick={()=>void p.retry()}>Volver a reconocer</button>}
      {p.saving&&<small role="status">Guardando cambios…</small>}{p.saveError&&<div role="alert"><p>{p.saveError}</p><button className="secondary" onClick={()=>void p.flush().catch(()=>{})}>Guardar de nuevo</button></div>}
    </>}
  </div>;
}
export function CaptionExportChoice({close,without}:{close:()=>void;without:()=>void}){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{const old=document.activeElement as HTMLElement|null;root.current?.querySelector<HTMLButtonElement>('button')?.focus();return()=>old?.focus();},[]);
  return <div className="caption-dialog-backdrop"><div ref={root} className="caption-dialog" role="dialog" aria-modal="true" aria-labelledby="caption-export-title" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const buttons=[...root.current!.querySelectorAll<HTMLButtonElement>('button')],i=buttons.indexOf(document.activeElement as HTMLButtonElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}}}><h2 id="caption-export-title">Los subtítulos aún no están listos</h2><p>Puedes esperar a que terminen o descargar este video sin subtítulos.</p><div><button className="secondary" onClick={close}>Seguir esperando</button><button className="primary" onClick={without}>Exportar sin subtítulos</button></div></div></div>;
}
