import {useEffect,useRef,useState} from 'react';
import type {CaptionDocument,CaptionState} from '../../shared/captions';
interface Props {active:boolean;toggle:()=>void;state:CaptionState;document:CaptionDocument|null;saving:boolean;saveError:string;edit:(id:string,text:string)=>void;remove:(id:string)=>void;flush:()=>Promise<unknown>;retry:()=>Promise<void>;seek:(time:number)=>void}
export const captionSummary=(state:CaptionState,active:boolean)=>!active?'Ocultos':({idle:'Automáticos',downloading:'Descargando…',transcribing:'Generando…',ready:'Listos',empty:'Sin voz',error:'Reintentar',paused:'En pausa'}[state.phase]);
const stamp=(t:number)=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
export function CaptionControls(p:Props){
  const [editing,setEditing]=useState(false),[page,setPage]=useState(0),working=['downloading','transcribing','idle'].includes(p.state.phase)&&!p.document;
  const cues=p.document?.cues||[],pages=Math.max(1,Math.ceil(cues.length/20)),index=Math.min(page,pages-1);
  return <div className="caption-controls">
    <div className="caption-toggle"><span>Subtítulos automáticos</span><button type="button" role="switch" aria-label="Mostrar subtítulos" aria-checked={p.active} onClick={p.toggle}>{p.active?'Activados':'Ocultos'}</button></div>
    {p.active&&<><small className="caption-note">Español · Procesado en tu equipo</small><p role="status" className="caption-status">{p.state.message||'Preparando subtítulos…'}</p>{working&&p.state.percent!==undefined&&<progress aria-label="Progreso de subtítulos" max={100} value={p.state.percent}/>}
      {p.state.source==='mixed'&&<p className="caption-note">Esta toma usa el audio del video: puede incluir voces del sistema.</p>}
      {((!p.document&&['error','paused'].includes(p.state.phase))||p.state.phase==='empty')&&<button className="secondary" onClick={()=>void p.retry()}>Reintentar</button>}
      {!!cues.length&&<button className="secondary" aria-expanded={editing} onClick={()=>setEditing(!editing)}>{editing?'Cerrar edición':'Editar texto'}</button>}
      {editing&&<div className="caption-edit-list">{cues.slice(index*20,index*20+20).map((cue,i)=><div className="caption-edit-cue" key={cue.id}><div><button className="text-button" onClick={()=>p.seek(cue.start+.12)} aria-label={`Ver subtítulo ${index*20+i+1}`}>{stamp(cue.start)} – {stamp(cue.end)}</button><button className="text-button" onClick={()=>p.remove(cue.id)} aria-label={`Eliminar subtítulo ${index*20+i+1}`}>Eliminar</button></div><textarea aria-label={`Subtítulo ${index*20+i+1}`} maxLength={1000} rows={2} value={cue.text} onFocus={()=>p.seek(cue.start+.12)} onChange={e=>p.edit(cue.id,e.target.value)} onBlur={()=>void p.flush().catch(()=>{})}/></div>)}{pages>1&&<nav aria-label="Fragmentos de subtítulos"><button className="secondary" disabled={!index} onClick={()=>setPage(index-1)}>Anterior</button><span>{index+1} de {pages}</span><button className="secondary" disabled={index+1===pages} onClick={()=>setPage(index+1)}>Siguiente</button></nav>}</div>}
      {p.saving&&<small role="status">Guardando cambios…</small>}{p.saveError&&<div role="alert"><p>{p.saveError}</p><button className="secondary" onClick={()=>void p.flush().catch(()=>{})}>Guardar de nuevo</button></div>}
    </>}
  </div>;
}
export function CaptionExportChoice({close,without}:{close:()=>void;without:()=>void}){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{const old=document.activeElement as HTMLElement|null;root.current?.querySelector<HTMLButtonElement>('button')?.focus();return()=>old?.focus();},[]);
  return <div className="caption-dialog-backdrop"><div ref={root} className="caption-dialog" role="dialog" aria-modal="true" aria-labelledby="caption-export-title" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const buttons=[...root.current!.querySelectorAll<HTMLButtonElement>('button')],i=buttons.indexOf(document.activeElement as HTMLButtonElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}}}><h2 id="caption-export-title">Los subtítulos aún no están listos</h2><p>Puedes esperar a que terminen o descargar este video sin subtítulos.</p><div><button className="secondary" onClick={close}>Seguir esperando</button><button className="primary" onClick={without}>Exportar sin subtítulos</button></div></div></div>;
}
