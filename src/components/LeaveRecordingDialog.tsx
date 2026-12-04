import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { LeaveRecordingChoice } from '../../shared/types';
import { Wordmark } from './ui';

type Decision = LeaveRecordingChoice | null;
function LeaveRecordingDialog({ saved, decide }: { saved: boolean; decide: (choice: Decision) => void }) {
  const element = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = element.current!; dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={element} className="leave-recording-dialog" aria-labelledby="leave-recording-title" aria-describedby="leave-recording-description" onCancel={event => { event.preventDefault(); decide(null); }}>
    <div className="leave-recording-brand"><Wordmark /><button type="button" className="icon-button" aria-label="Seguir editando" title="Seguir editando" autoFocus onClick={() => decide(null)}><X size={21} /></button></div>
    <h2 id="leave-recording-title">{saved ? '¿Guardar el nuevo nombre?' : '¿Guardar antes de salir?'}</h2>
    <p id="leave-recording-description">{saved ? 'El borrador seguirá guardado.' : 'Si sales sin guardar, se eliminará.'}</p>
    <div className="leave-recording-actions"><button type="button" className="secondary" onClick={() => decide('discard')}>{saved ? 'Salir sin cambios' : 'Eliminar y salir'}</button><button type="button" className="primary" onClick={() => decide('save')}>Guardar y salir</button></div>
  </dialog>;
}

/** The pending navigation owns one decision; closing the editor cancels it. */
export function useLeaveRecordingDialog() {
  const [saved, setSaved] = useState<boolean | null>(null);
  const pending = useRef<((choice: Decision) => void) | null>(null);
  const decide = useCallback((choice: Decision) => {
    const resolve = pending.current; pending.current = null; setSaved(null); resolve?.(choice);
  }, []);
  const ask = useCallback((isSaved: boolean): Promise<Decision> => {
    if (pending.current) return Promise.resolve(null);
    setSaved(isSaved); return new Promise(resolve => { pending.current = resolve; });
  }, []);
  useEffect(() => () => { pending.current?.(null); pending.current = null; }, []);
  return { ask, open: saved !== null, dialog: saved !== null ? <LeaveRecordingDialog saved={saved} decide={decide} /> : null };
}
