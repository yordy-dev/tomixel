import {CaptionStyles} from './CaptionStyles';
import type {CaptionStyle} from '../../shared/caption-style';
import {useEffect,useRef} from 'react';
import {captionZone,supportsCaptions,type CaptionDocument,type CaptionState} from '../../shared/captions';
import type {EditorFormat,Point} from '../../shared/reframe';
interface Props {format:EditorFormat;movePosition:(point:Point|null)=>void;style:CaptionStyle;changeStyle:(style:CaptionStyle)=>void;active:boolean;toggle:()=>void;state:CaptionState;document:CaptionDocument|null;saving:boolean;saveError:string;flush:()=>Promise<unknown>;retry:()=>Promise<void>}

function CaptionPosition({format,move}: {format:EditorFormat;move:(point:Point|null)=>void}) {
  if (!supportsCaptions(format)) return null;
  const frameWidth = 1920;
  const zone = captionZone(format, frameWidth);
  const {left,right,top,bottom} = zone.bounds;
  const percent = (value:number,min:number,max:number) => Math.round(Math.max(0, Math.min(1, (value-min)/(max-min))) * 100);
  const horizontal = percent(zone.x,left,right), vertical = percent(zone.y,top,bottom);
  const place = (x:number,y:number) => move({x:(x+zone.width/2)/frameWidth,y:(y+zone.height/2)/zone.frameHeight});
  return <fieldset className="caption-placement">
    <legend>Ubicación</legend>
    <label><span>Horizontal</span><input type="range" aria-label="Ubicación horizontal del subtítulo" min={0} max={100} value={horizontal} onChange={event => place(left+(right-left)*Number(event.target.value)/100,zone.y)} /></label>
    <label><span>Vertical</span><input type="range" aria-label="Ubicación vertical del subtítulo" min={0} max={100} value={vertical} onChange={event => place(zone.x,top+(bottom-top)*Number(event.target.value)/100)} /></label>
    {format.captionPositions?.[format.output] && <button type="button" className="text-button" onClick={() => move(null)}>Restablecer ubicación</button>}
  </fieldset>;
}
export const captionSummary=(state:CaptionState,active:boolean)=>!active?'Ocultos':({idle:'Automáticos',downloading:'Descargando…',transcribing:'Generando…',ready:'Listos',empty:'Sin voz',error:'Reintentar',paused:'En pausa'}[state.phase]);
export function CaptionControls(p:Props){
  const working=['downloading','transcribing'].includes(p.state.phase)||p.state.phase==='idle'&&!p.document;
  return <div className="caption-controls">
    <div className="caption-toggle"><span>Subtítulos automáticos</span><button type="button" role="switch" aria-label="Mostrar subtítulos" aria-checked={p.active} onClick={p.toggle}>{p.active?'Activados':'Ocultos'}</button></div>
    {p.active&&<>{p.state.phase!=='ready'&&<p role="status" className="caption-status">{p.state.message||'Preparando subtítulos…'}</p>}{working&&p.state.percent!==undefined&&<progress aria-label="Progreso de subtítulos" max={100} value={p.state.percent}/>}
      {p.state.source==='mixed'&&<p className="caption-note">Esta toma usa el audio del video: puede incluir voces del sistema.</p>}
      {((!p.document&&['error','paused'].includes(p.state.phase))||p.state.phase==='empty')&&<button className="secondary" onClick={()=>void p.retry()}>Reintentar</button>}
      {!!p.document?.cues.length && <CaptionPosition format={p.format} move={p.movePosition} />}
      <CaptionStyles value={p.style} change={p.changeStyle}/>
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
