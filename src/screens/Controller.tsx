import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, MoreHorizontal, Pause, Play, RotateCcw, ScrollText, Settings2, Square, Video, VideoOff, X, SkipForward, ZoomIn } from 'lucide-react';
import type { RecorderSnapshot } from '../services/recorder';
import { duration } from '../utils/format';

function ZoomPreview({ stream, zoom }: { stream: MediaStream; zoom: number }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { const element = video.current; if (!element) return; element.srcObject = stream; void element.play().catch(() => {}); return () => { element.srcObject = null; }; }, [stream]);
  return <section className="zoom-live"><div><strong>Vista del zoom grabado</strong><span>{zoom}%</span></div><video ref={video} className="zoom-live-preview" aria-label="Vista en vivo del zoom grabado" autoPlay muted playsInline /></section>;
}

export function Controller({ state, pause, mic, camera, zoom, stop, restart, settings, skip, teleprompter, teleprompterAvailable }: { state: RecorderSnapshot; pause: () => void; mic: () => void; camera: () => void; zoom: () => void; stop: () => void; restart: () => Promise<void>; settings: () => void; skip: () => void; teleprompter: () => void; teleprompterAvailable: boolean }) {
  const [confirmRestart, setConfirmRestart] = useState(false), [restarting, setRestarting] = useState(false), [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const closeMenu = () => { setMenuOpen(false); more.current?.focus(); };
  useEffect(() => {
    if (!menuOpen) return;
    menu.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !more.current?.contains(target)) setMenuOpen(false);
    };
    const closeWithEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeMenu(); };
    document.addEventListener('pointerdown', closeOutside); document.addEventListener('keydown', closeWithEscape);
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeWithEscape); };
  }, [menuOpen]);
  if (['countdown', 'preparing'].includes(state.phase)) return <div className="countdown-overlay"><div className="countdown-controls"><button className="countdown-action" aria-label="Cancelar" title="Cancelar grabación" onClick={stop}><X size={44} strokeWidth={1.8} /></button><div className="countdown-disc" role="timer" aria-live="polite"><strong key={state.countdown}>{state.phase === 'countdown' ? state.countdown || '¡Ya!' : '…'}</strong></div><button className="countdown-action" aria-label="Empezar ahora" title="Saltar cuenta regresiva" disabled={state.phase !== 'countdown'} onClick={skip}><SkipForward size={40} strokeWidth={1.8} /></button></div></div>;
  const paused = state.phase === 'paused', finishing = state.phase === 'finishing';
  return <div className="controller">
    <div className="controller-status titlebar">
      <span><i className={paused ? 'paused-dot' : 'live-dot'} />{finishing ? 'GUARDANDO' : paused ? 'EN PAUSA' : 'GRABANDO'}</span>
      <div className="controller-status-actions">
        <strong>{duration(state.elapsed)}</strong>
        <button className="icon-button controller-more" ref={more} aria-label="Más opciones" aria-haspopup="menu" aria-expanded={menuOpen && !finishing} aria-controls={menuOpen && !finishing ? 'controller-more-menu' : undefined} onClick={() => setMenuOpen(open => !open)} disabled={finishing || restarting}><MoreHorizontal size={19} /></button>
      </div>
    </div>
    <div className="controller-details">
      {menuOpen && !finishing ? <div ref={menu} id="controller-more-menu" className="controller-more-menu" role="menu" aria-label="Más opciones de captura"
          onKeyDown={event => {
            if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(event.key)) return;
            event.preventDefault();
            const [first, last] = event.currentTarget.querySelectorAll<HTMLButtonElement>('button');
            (event.target === first ? last : first)?.focus();
          }}>
          <button role="menuitem" onClick={() => { closeMenu(); teleprompter(); }} title={teleprompterAvailable ? 'Mostrar u ocultar teleprompter' : 'Abrir teleprompter; puedes escribir el guion en Ajustes'}><ScrollText size={14} /><span>Guion</span></button>
          <button role="menuitem" onClick={() => { closeMenu(); settings(); }}><Settings2 size={14} /><span>Ajustes</span></button>
        </div> : <div className="recording-health" title={`Maestro ${state.masterResolution} · MP4 ${state.deliveryResolution}`}>
          <span>{state.freeBytes ? `${(state.freeBytes / 1073741824).toFixed(1)} GB libres` : 'Comprobando disco'}</span>
          <span>{state.droppedFrames ? `${state.droppedFrames} fotogramas omitidos` : `Captura estable · ${state.masterResolution}`}</span>
        </div>}
    </div>
    <div className="controller-buttons"><button onClick={pause} disabled={finishing} aria-label={paused ? 'Reanudar' : 'Pausar'}>{paused ? <Play size={19} /> : <Pause size={19} />}<small>{paused ? 'Reanudar' : 'Pausar'}</small></button><button onClick={mic} disabled={finishing || !state.audioSettings} className={!state.mic ? 'muted-control' : ''} aria-label={state.mic ? 'Silenciar micrófono' : 'Activar micrófono'}>{state.mic ? <Mic size={19} /> : <MicOff size={19} />}<small>Mic {state.mic ? 'ON' : 'OFF'}</small></button><button onClick={camera} disabled={finishing || !state.cameraSettings} className={!state.camera ? 'muted-control' : ''} aria-label={state.camera ? 'Ocultar cámara' : 'Mostrar cámara'}>{state.camera ? <Video size={19} /> : <VideoOff size={19} />}<small>Cámara</small></button><button onClick={zoom} disabled={finishing} aria-label={`Zoom ${state.zoom}%`} title={`Ctrl + rueda: zoom manual. Nitidez real estimada hasta ${state.sharpZoomLimit}%.`}><ZoomIn size={19} /><small>Zoom {state.zoom}%</small></button><button onClick={() => setConfirmRestart(true)} disabled={finishing || restarting} aria-label="Reiniciar grabación"><RotateCcw size={19} /><small>Reiniciar</small></button><button className="stop" onClick={stop} disabled={finishing}><Square size={17} fill="currentColor" /><small>Detener</small></button></div>{state.zoom > 100 && state.previewStream ? <ZoomPreview stream={state.previewStream} zoom={state.zoom} /> : null}{confirmRestart && <div className="restart-confirm" role="dialog" aria-modal="true" aria-labelledby="restart-title"><div><RotateCcw size={22} /><strong id="restart-title">¿Reiniciar esta grabación?</strong><p>La toma actual se eliminará y comenzarás otra con la misma fuente.</p></div><footer><button className="secondary" onClick={() => setConfirmRestart(false)} disabled={restarting}>Cancelar</button><button className="primary" onClick={() => { setRestarting(true); void restart().finally(() => { setRestarting(false); setConfirmRestart(false); }); }} disabled={restarting}>{restarting ? 'Reiniciando…' : 'Reiniciar ahora'}</button></footer></div>}</div>;
}
