import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Monitor, AppWindow, RefreshCw, ScanLine, Check } from 'lucide-react';
import type { CaptureArea, Source } from '../../shared/types';
import { Header } from '../components/ui';

type SourceTab = 'screen' | 'window' | 'area';
const sourceTabs = [
  { id: 'screen', label: 'Pantallas', icon: Monitor },
  { id: 'window', label: 'Ventanas', icon: AppWindow },
  { id: 'area', label: 'Seleccionar área', icon: ScanLine },
] as const;
const minCrop = .05;
const corners = ['nw', 'ne', 'sw', 'se'] as const;
type Corner = typeof corners[number];
type Point = { x: number; y: number };
type Gesture = { id: number; start: Point; previous: CaptureArea | null; corner?: Corner; move: boolean };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const hasPreview = (source: Source) => !!source.thumbnail && source.thumbnail !== 'data:image/png;base64,';

export function SourcePicker({ select, back }: { select: (s: Source) => void; back: () => void }) {
  const [sources, setSources] = useState<Source[]>([]), [tab, setTab] = useState<SourceTab>('screen'), [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [areaSource, setAreaSource] = useState<Source | null>(null), [crop, setCrop] = useState<CaptureArea | null>(null);
  const [preview, setPreview] = useState<{ thumbnail: string; ratio: number } | null>(null);
  const drag = useRef<Gesture | null>(null);
  const content = useRef<HTMLDivElement>(null);
  async function refresh() {
    setLoading(true);
    setFailed(false);
    try {
      const next = await window.desktop.sources();
      const display = next.find(s => s.id === areaSource?.id) ?? next.find(s => s.id.startsWith('screen:')) ?? null;
      if (display?.id !== areaSource?.id || display?.width !== areaSource?.width || display?.height !== areaSource?.height) setCrop(null);
      setSources(next);
      setAreaSource(display);
    } catch { setFailed(true); } finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);
  function selectTab(next: SourceTab) {
    setTab(next);
    if (content.current) content.current.scrollTop = 0;
  }
  function point(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: clamp((event.clientX - bounds.left) / bounds.width, 0, 1), y: clamp((event.clientY - bounds.top) / bounds.height, 0, 1) };
  }
  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || drag.current) return;
    const start = point(event);
    const target = event.target as HTMLElement;
    const corner = corners.find(value => target.dataset.corner === value);
    const move = !corner && !!target.closest('.area-selection');
    drag.current = { id: event.pointerId, start, previous: crop, corner, move };
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!corner && !move) setCrop(null);
  }
  function updateCrop(event: PointerEvent<HTMLDivElement>, finish = false) {
    if (drag.current?.id !== event.pointerId) return;
    const { start, previous, corner, move } = drag.current;
    const current = point(event);
    const dx = current.x - start.x, dy = current.y - start.y;
    let next: CaptureArea;
    if (previous && corner) {
      const right = previous.x + previous.width, bottom = previous.y + previous.height;
      const west = corner.endsWith('w'), north = corner.startsWith('n');
      const width = west ? clamp(previous.width - dx, minCrop, right) : clamp(previous.width + dx, minCrop, 1 - previous.x);
      const height = north ? clamp(previous.height - dy, minCrop, bottom) : clamp(previous.height + dy, minCrop, 1 - previous.y);
      next = { x: west ? right - width : previous.x, y: north ? bottom - height : previous.y, width, height };
    } else if (previous && move) {
      next = { ...previous, x: clamp(previous.x + dx, 0, 1 - previous.width), y: clamp(previous.y + dy, 0, 1 - previous.height) };
    } else {
      next = { x: Math.min(start.x, current.x), y: Math.min(start.y, current.y), width: Math.abs(dx), height: Math.abs(dy) };
    }
    setCrop(finish && (next.width < minCrop || next.height < minCrop) ? null : next);
    if (finish) drag.current = null;
  }
  function cancelDrag() {
    if (!drag.current) return;
    setCrop(drag.current.previous);
    drag.current = null;
  }
  function moveWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const { key, shiftKey } = event;
    const dx = key === 'ArrowRight' ? .02 : key === 'ArrowLeft' ? -.02 : 0;
    const dy = key === 'ArrowDown' ? .02 : key === 'ArrowUp' ? -.02 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    setCrop(current => {
      const { x, y, width, height } = current && current.width >= minCrop && current.height >= minCrop ? current : { x: .25, y: .25, width: .5, height: .5 };
      return shiftKey ? { x, y, width: clamp(width + dx, minCrop, 1 - x), height: clamp(height + dy, minCrop, 1 - y) }
        : { x: clamp(x + dx, 0, 1 - width), y: clamp(y + dy, 0, 1 - height), width, height };
    });
  }
  const screens = sources.filter(s => s.id.startsWith('screen:'));
  const choices = tab === 'screen' ? screens : sources.filter(s => s.id.startsWith('window:'));
  const validCrop = crop && crop.width >= minCrop && crop.height >= minCrop ? crop : null;
  const showArea = tab === 'area' && !loading && !failed && areaSource && hasPreview(areaSource);
  const previewRatio = preview && preview.thumbnail === areaSource?.thumbnail ? preview.ratio : areaSource?.width && areaSource.height ? areaSource.width / areaSource.height : 16 / 9;
  const size = crop && areaSource?.width && areaSource.height ? `${Math.round(areaSource.width * crop.width)} × ${Math.round(areaSource.height * crop.height)} px`
    : crop ? `${Math.round(crop.width * 100)}% × ${Math.round(crop.height * 100)}%` : '';
  return <><Header back={back} /><main className="source-page">
    <div className="source-controls">
      <div className="source-page-heading"><h1>Elige tu escenario</h1><button className="icon-button" aria-label="Actualizar fuentes" title="Actualizar fuentes" disabled={loading} onClick={() => void refresh()}><RefreshCw size={16} /></button></div>
      <div className="segment source-tabs" role="group" aria-label="Tipo de captura">{sourceTabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'active' : ''} aria-pressed={tab === id} onClick={() => selectTab(id)}><Icon size={16} /><span>{label}</span></button>)}</div>
    </div>
    <div className="source-results" ref={content} onClick={event => {
      if (tab === 'area' && !(event.target as Element).closest('.area-stage,button')) setCrop(null);
    }}>
    {loading ? <p className="source-message" role="status">Buscando fuentes disponibles…</p> : failed ? <div className="source-message" role="alert"><p>No se pudieron cargar las fuentes.</p><button className="secondary" onClick={() => void refresh()}>Reintentar</button></div>
      : tab !== 'area' ? choices.length ? <div className="sources-grid">
        {choices.map(source => <button className="source-tile" key={source.id} onClick={() => select(source)} title={source.name}>
          <span className="source-thumbnail">{hasPreview(source) ? <img src={source.thumbnail} alt="" /> : tab === 'screen' ? <Monitor size={26} /> : <AppWindow size={26} />}</span>
          <span className="source-tile-name">{source.icon && <img className="app-icon" src={source.icon} alt="" />}<strong>{source.name}</strong></span>
        </button>)}
      </div> : <div className="source-message"><p>{tab === 'screen' ? 'No hay pantallas disponibles.' : 'No hay ventanas disponibles. Abre la que quieras grabar y actualiza la lista.'}</p><button className="secondary" onClick={() => void refresh()}>Actualizar</button></div>
      : areaSource ? <section className="area-picker">
        {screens.length > 1 && <div className="area-screens" role="group" aria-label="Pantalla para seleccionar área">{screens.map(screen => <button key={screen.id} aria-pressed={areaSource.id === screen.id} onClick={() => { if (areaSource.id !== screen.id) { setAreaSource(screen); setCrop(null); } }}><Monitor size={14} /><span>{screen.name}</span></button>)}</div>}
        {!hasPreview(areaSource) ? <div className="source-message"><p>Esta pantalla no tiene una vista previa disponible.</p><button className="secondary" onClick={() => void refresh()}>Actualizar</button></div> : <>
        <p className="area-instructions" id="area-instructions"><span>Arrastra para marcar el área.</span> <small>Flechas para mover · Mayús + flechas para ajustar</small></p>
        <div className="area-stage" role="group" tabIndex={0} aria-label="Área de grabación" aria-describedby="area-instructions area-size" style={{ '--area-ratio': previewRatio } as CSSProperties}
          onKeyDown={moveWithKeyboard}
          onPointerDown={beginDrag}
          onPointerMove={event => updateCrop(event)}
          onPointerUp={event => updateCrop(event, true)}
          onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
          <img src={areaSource.thumbnail} alt="" draggable={false} onLoad={({ currentTarget: image }) => { if (image.naturalHeight) setPreview({ thumbnail: areaSource.thumbnail, ratio: image.naturalWidth / image.naturalHeight }); }} />
          {crop && <div className="area-selection" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.width * 100}%`, height: `${crop.height * 100}%` }}>
            {validCrop && corners.map(corner => <span key={corner} className="area-corner" data-corner={corner} aria-hidden="true" />)}
          </div>}
        </div>
        </>}
      </section> : <p className="source-message">No hay una pantalla disponible para seleccionar un área.</p>}
    {tab === 'window' && !loading && !failed && choices.length > 0 && <p className="footnote">Las ventanas minimizadas o protegidas pueden no aparecer.</p>}
    </div>
    {showArea && <footer className="area-actions">
      <span id="area-size">{validCrop ? size : 'Mínimo 5 % de ancho y alto'}</span>
      <button className="primary" disabled={!validCrop} onClick={() => { if (validCrop) select({ ...areaSource, name: `Área seleccionada · ${areaSource.name}`, crop: validCrop }); }}><Check size={16} />Usar esta área</button>
    </footer>}
  </main></>;
}
