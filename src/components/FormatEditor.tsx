import { useEffect, useRef } from 'react';
import { RectangleVertical, X } from 'lucide-react';
import { frameNames, type EditorFormat, type FrameMode } from '../../shared/reframe';

const modes: FrameMode[] = ['fixed', 'follow', 'fit'];

function useFormatMenu() {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => { if (details.current && !details.current.contains(e.target as Node)) details.current.open = false; };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && details.current?.open) { details.current.open = false; details.current.querySelector('summary')?.focus(); } };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, []);
  return details;
}
export function ModeChoices({active,disabled,tracking,choose}:{active?:FrameMode;disabled:boolean;tracking:boolean;choose:(mode:FrameMode)=>void}) {
  return <div className="format-modes">{modes.map(mode=><button key={mode} aria-pressed={active===mode} disabled={disabled||mode==='follow'&&!tracking} onClick={()=>choose(mode)}>{frameNames[mode]}</button>)}</div>;
}
export function FormatMenu({ value, change, available, disabled, tracking }: { value: EditorFormat; change: (value: EditorFormat) => boolean; available: boolean; disabled: boolean; tracking: boolean }) {
  const details = useFormatMenu();
  return <details className="format-menu" ref={details}><summary className="secondary" role="button" aria-label="Formato"><RectangleVertical size={17} />Formato</summary><section className="format-popover" aria-label="Formato de salida">
    <div className="format-title"><strong>Formato</strong><button className="icon-button" aria-label="Cerrar formato" onClick={() => { if (details.current) details.current.open = false; }}><X size={16} /></button></div>
    <label className="format-output">Salida<select aria-label="Formato de salida" disabled={disabled} value={value.output} onChange={e => change({ ...value, output: e.target.value as EditorFormat['output'] })}><option value="original">Original</option><option value="vertical" disabled={!available}>Vertical · 9:16</option></select></label>
    {!available && <p className="format-note">Para crear el vertical, graba una toma nueva con cámara activada. Esta grabación conserva su formato original.</p>}
    {value.output === 'vertical' && <><span className="format-label">Cámara arriba · pantalla abajo</span><div className="format-ratios">{([30,50] as const).map(share => <button className="secondary" key={share} aria-pressed={value.cameraShare === share} disabled={disabled} onClick={() => change({ ...value, cameraShare: share })}>{share} / {100-share}</button>)}</div><span className="format-label">Encuadre base</span><ModeChoices active={value.base} disabled={disabled} tracking={tracking} choose={mode=>{change({...value,base:mode});}} /><p className="format-note">Se aplica donde no hayas elegido otro encuadre.</p>{!tracking && <p className="format-note">Esta toma no tiene posiciones del cursor. Usa Fijo o Mostrar todo. Para seguir el mouse, graba una pantalla o un área.</p>}</>}
  </section></details>;
}
