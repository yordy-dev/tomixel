import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cameraFrames, type CameraFrame } from '../../shared/camera-frames';
import type { Settings } from '../../shared/types';
import { CameraFramePainter, darkCameraFrame, paintCameraAvatar } from '../services/camera-frame';

function FrameSample({ frame, theme }: { frame: typeof cameraFrames[number]; theme: Settings['theme'] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current; if (!element) return;
    const painter = new CameraFramePainter(), ctx = element.getContext('2d'); if (!ctx) return;
    let animation = 0, last = 0, visible = false;
    const draw = () => {
      const scale = Math.min(devicePixelRatio || 1, 2), size = Math.round(element.clientWidth * scale);
      if (!size) return;
      if (element.width !== size || element.height !== size) { element.width = element.height = size; }
      ctx.clearRect(0, 0, size, size);
      painter.draw(ctx, frame.id, { x: size * .07, y: size * .07, size: size * .86 }, Date.now(), paintCameraAvatar, darkCameraFrame(theme));
    };
    const tick = (now: number) => {
      if (!visible || document.hidden) { animation = 0; return; }
      if (now - last >= 1000 / 24) { draw(); last = now; }
      animation = requestAnimationFrame(tick);
    };
    const start = () => { draw(); if (frame.animated && visible && !document.hidden && !animation) animation = requestAnimationFrame(tick); };
    const observer = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; start(); });
    const resize = new ResizeObserver(draw);
    observer.observe(element); resize.observe(element); document.addEventListener('visibilitychange', start); draw();
    return () => { cancelAnimationFrame(animation); observer.disconnect(); resize.disconnect(); document.removeEventListener('visibilitychange', start); };
  }, [frame.id, theme]);
  return <canvas ref={canvas} width={112} height={112} aria-label={`Muestra de ${frame.name}`} />;
}

export function CameraFrames({ value, theme, change, error }: { value: CameraFrame; theme: Settings['theme']; change: (frame: CameraFrame) => Promise<void>; error: (e: unknown) => void }) {
  const track = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; left: number; moved: boolean } | null>(null), ignoreClick = useRef(false);
  const [edges, setEdges] = useState({ start: true, end: false }), [busy, setBusy] = useState(false);
  useEffect(() => {
    const element = track.current; if (!element) return;
    const update = () => setEdges({ start: element.scrollLeft < 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 });
    const observer = new ResizeObserver(update); observer.observe(element); element.addEventListener('scroll', update); update();
    const selected = element.querySelector('[aria-pressed="true"]');
    if (selected) element.scrollLeft = Math.max(0, selected.getBoundingClientRect().left - element.getBoundingClientRect().left - 14);
    return () => { observer.disconnect(); element.removeEventListener('scroll', update); };
  }, []);
  function move(direction: number) { const element = track.current; if (element) element.scrollBy({ left: direction * element.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }
  async function select(frame: CameraFrame) { if (busy) return; setBusy(true); try { await change(frame); } catch (reason) { error(reason); } finally { setBusy(false); } }
  return <><div className="camera-frame-heading"><h2>Marcos</h2><div><button type="button" className="icon-button" aria-label="Marcos anteriores" disabled={edges.start} onClick={() => move(-1)}><ChevronLeft size={18} /></button><button type="button" className="icon-button" aria-label="Más marcos" disabled={edges.end} onClick={() => move(1)}><ChevronRight size={18} /></button></div></div>
    <section className="settings-card camera-frames-card"><div ref={track} className="camera-frame-track" role="group" aria-label="Marcos de cámara"
      onPointerDown={event => { if (event.button === 0) { ignoreClick.current = false; drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false }; } }}
      onPointerMove={event => { const start = drag.current; if (!start) return; const delta = event.clientX - start.x; if (Math.abs(delta) > 6) { start.moved = true; ignoreClick.current = true; event.currentTarget.setPointerCapture(event.pointerId); } if (start.moved) { event.preventDefault(); event.currentTarget.scrollLeft = start.left - delta; } }}
      onPointerUp={event => { drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); window.setTimeout(() => { ignoreClick.current = false; }, 0); }}
      onPointerCancel={() => { drag.current = null; ignoreClick.current = false; }}
      onClickCapture={event => { if (ignoreClick.current) { event.preventDefault(); event.stopPropagation(); } }}>
      {cameraFrames.map(frame => <button className="camera-frame-choice" type="button" data-frame={frame.id} key={frame.id} aria-label={`Marco ${frame.name}`} aria-pressed={value === frame.id} disabled={busy} onClick={() => void select(frame.id)}><FrameSample frame={frame} theme={theme} /><span>{frame.name}</span></button>)}
    </div></section></>;
}
