import {CaptionOnVideo} from '../components/CaptionOnVideo';
import {useCaptions} from '../services/use-captions';
import {captionsEnabled,captionAppearance,supportsCaptions,withCaptionPosition} from '../../shared/captions';
import {CaptionControls,CaptionExportChoice,captionSummary} from '../components/CaptionControls';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Clipboard, Download, FastForward, FolderOpen, Maximize, Minimize, MoreHorizontal, Pencil, Pause, Play, Redo2, Rewind, RotateCcw, Save, Scissors, StepBack, StepForward, Trash2, Undo2, X } from 'lucide-react';
import type { CutRange, Recording, Settings } from '../../shared/types';
import { BrandMark, Header } from '../components/ui';
import { mergeCuts, skipRemovedTime } from '../services/editor';
import { bytes, duration } from '../utils/format';
import { activeFraming,withFraming,usesComposition,defaultFormat, normalizeFormat, type EditorFormat, type EditorSources,type Point } from '../../shared/reframe';
import {presentationExportPlan} from '../../shared/presentation-quality';
import {makePresentationAssets} from '../services/presentation-render';
import { FormatPanel } from '../components/FormatEditor';
import { FramingTimeline } from '../components/FramingTimeline';
import { VerticalPreview } from '../components/VerticalPreview';
import { useLeaveRecordingDialog } from '../components/LeaveRecordingDialog';
import {InspectorDivider,useInspectorWidth} from '../components/InspectorDivider';
import {useFrameUpdate} from '../components/useFrameUpdate';

function preciseTime(seconds: number) { const safe = Math.max(0, seconds); return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${(safe % 60).toFixed(3).padStart(6, '0')}`; }
function clamp(value: number, total: number) { return Math.max(0, Math.min(total, value)); }

function ScreenshotCrop({ image, close, copy, fail }: { image: HTMLCanvasElement; close: () => void; copy: (value: ArrayBuffer) => Promise<void>; fail: (error: unknown) => void }) {
  const box = useRef<HTMLDivElement>(null), preview = useRef<HTMLCanvasElement>(null), drag = useRef<{ x: number; y: number } | null>(null);
  const [area, setArea] = useState({ x: .1, y: .1, width: .8, height: .8 }), [encoding, setEncoding] = useState(false);
  useEffect(() => {
    const canvas = preview.current; if (!canvas) return;
    const width = Math.min(1280, image.width), height = Math.max(1, Math.round(width * image.height / image.width));
    canvas.width = width; canvas.height = height; canvas.getContext('2d')?.drawImage(image, 0, 0, width, height);
  }, [image]);
  function point(event: React.PointerEvent) { const rect = box.current!.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) }; }
  function finish() { drag.current = null; }
  async function output() {
    setEncoding(true);
    try {
      const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.width * area.width)); canvas.height = Math.max(1, Math.round(image.height * area.height));
      canvas.getContext('2d')!.drawImage(image, image.width * area.x, image.height * area.y, image.width * area.width, image.height * area.height, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('No se pudo preparar la captura PNG.')), 'image/png'));
      await copy(await blob.arrayBuffer());
    } catch (error) { fail(error); } finally { setEncoding(false); }
  }
  return <div className="screenshot-modal" role="dialog" aria-modal="true" aria-label="Recortar captura"><div className="screenshot-card"><div className="trim-heading"><span><Camera size={17} />Recortar captura</span><button className="icon-button" aria-label="Cerrar" disabled={encoding} onClick={close}><X size={17} /></button></div><p>Arrastra sobre el fotograma para elegir el área que quieres copiar.</p><div ref={box} className="screenshot-stage" style={{ aspectRatio: `${image.width}/${image.height}` }} onPointerDown={event => { if (encoding) return; const value = point(event); drag.current = value; setArea({ ...value, width: 0, height: 0 }); event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => { if (!drag.current) return; const value = point(event), start = drag.current; setArea({ x: Math.min(start.x, value.x), y: Math.min(start.y, value.y), width: Math.abs(value.x - start.x), height: Math.abs(value.y - start.y) }); }} onPointerUp={finish} onPointerCancel={finish}><canvas ref={preview} /><span style={{ left: `${area.x * 100}%`, top: `${area.y * 100}%`, width: `${area.width * 100}%`, height: `${area.height * 100}%` }} /></div><div className="screenshot-actions"><button className="secondary" disabled={encoding} onClick={() => setArea({ x: 0, y: 0, width: 1, height: 1 })}>Usar fotograma completo</button><button className="primary" disabled={encoding || area.width < .01 || area.height < .01} onClick={() => void output()}>{encoding ? 'Copiando…' : <><Clipboard size={15} />Copiar al portapapeles</>}</button></div></div></div>;
}

async function makeTimelineAssets(source: string, total: number) {
  const video = document.createElement('video'); video.crossOrigin = 'anonymous'; video.src = source; video.muted = true; video.preload = 'auto';
  await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(new Error('No se pudieron generar las miniaturas.')); });
  const thumbnails: string[] = [], canvas = document.createElement('canvas'); canvas.width = 160; canvas.height = 90; const ctx = canvas.getContext('2d')!;
  for (let index = 0; index < 8; index++) { video.currentTime = Math.min(Math.max(0, total - .02), total * index / 7); await new Promise<void>(resolve => video.addEventListener('seeked', () => resolve(), { once: true })); ctx.drawImage(video, 0, 0, canvas.width, canvas.height); thumbnails.push(canvas.toDataURL('image/jpeg', .65)); }
  video.removeAttribute('src'); video.load(); return thumbnails;
}

export function Preview({ recording, update, back, again, error, registerLeaveGuard }: { recording: Recording; update: (r: Recording) => void; back: () => void; again: () => void; error: (e: unknown) => void; registerLeaveGuard: (guard: (() => Promise<boolean>) | null) => void; resolution: Settings['captureResolution'] }) {
  const moreMenu = useRef<HTMLDetailsElement>(null);
  const inspector=useInspectorWidth();
  const discarded = useRef(false);
  const leaveDialog = useLeaveRecordingDialog();
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLDivElement>(null), controlsTimer = useRef<number | undefined>(undefined);
  const controlsHeld = useRef(false), scrubWasPlaying = useRef<boolean | null>(null);
  const clickTimer = useRef<number | undefined>(undefined), clickWasPaused = useRef(true);
  const [controlsVisible, setControlsVisible] = useState(false), [fullscreen, setFullscreen] = useState(false);
  function hidePlayerControls() { window.clearTimeout(controlsTimer.current); if (!controlsHeld.current) setControlsVisible(false); }
  function showPlayerControls() {
    window.clearTimeout(controlsTimer.current); setControlsVisible(true);
    if (!controlsHeld.current) controlsTimer.current = window.setTimeout(() => setControlsVisible(false), 2000);
  }
  function beginControls() { controlsHeld.current = true; showPlayerControls(); }
  function finishScrub() {
    scrubUpdate.flush();
    const resume = scrubWasPlaying.current; scrubWasPlaying.current = null;
    const element = video.current;
    if (resume && element && element.currentTime < element.duration) void element.play().catch(error);
  }
  function finishControls() {
    if (!controlsHeld.current) return;
    controlsHeld.current = false; finishScrub();
    if (player.current?.matches(':hover')) showPlayerControls(); else hidePlayerControls();
  }
  function cancelVideoClick() { window.clearTimeout(clickTimer.current); }
  function togglePlayback() {
    cancelVideoClick(); const element = video.current;
    if (element?.paused) void element.play().catch(error); else element?.pause();
  }
  function videoClick(event: React.MouseEvent<HTMLElement>) {
    cancelVideoClick();
    if (event.detail > 1) return;
    clickWasPaused.current = video.current?.paused ?? true;
    clickTimer.current = window.setTimeout(togglePlayback, 300);
  }
  function videoDoubleClick() {
    cancelVideoClick(); const element = video.current;
    if (element && element.paused !== clickWasPaused.current) {
      if (clickWasPaused.current) element.pause(); else void element.play().catch(error);
    }
    void toggleFullscreen();
  }
  useEffect(() => {
    const changed = () => { setFullscreen(document.fullscreenElement === player.current); showPlayerControls(); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && document.fullscreenElement === player.current) { event.preventDefault(); void document.exitFullscreen().catch(error); } };
    document.addEventListener('fullscreenchange', changed);
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerup', finishControls); document.addEventListener('pointercancel', finishControls);
    return () => { document.removeEventListener('fullscreenchange', changed); document.removeEventListener('keydown', escape); document.removeEventListener('pointerup', finishControls); document.removeEventListener('pointercancel', finishControls); window.clearTimeout(controlsTimer.current); cancelVideoClick(); };
  }, []);
  useEffect(() => () => cancelVideoClick(), [recording.id]);
  async function toggleFullscreen() {
    cancelVideoClick();
    try { if (document.fullscreenElement === player.current) await document.exitFullscreen(); else await player.current?.requestFullscreen(); }
    catch (reason) { error(reason); }
  }
  function closeMore() { if (moreMenu.current) moreMenu.current.open = false; }
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!moreMenu.current?.contains(event.target as Node)) closeMore(); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && moreMenu.current?.open) { closeMore(); moreMenu.current.querySelector('summary')?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, []);
  const video = useRef<HTMLVideoElement>(null), timeline = useRef<HTMLDivElement>(null), drag = useRef<{ kind: 'select'; start: number; moved: boolean } | { kind: 'resize'; index: number; edge: 'start' | 'end' } | null>(null), manualSeek = useRef<number | null>(null), manualSeekTimer = useRef<number | undefined>(undefined), editsReady = useRef(false);
  const [title, setTitle] = useState(recording.title), [busy, setBusy] = useState(false), [loadingEditor, setLoadingEditor] = useState(true), [source, setSource] = useState(''), [progress, setProgress] = useState({ percent: 0, stage: 'Preparando vista previa' });
  const [format, setFormat] = useState<EditorFormat>(recording.format || defaultFormat()), [formatHistory, setFormatHistory] = useState<EditorFormat[]>([]), [sources, setSources] = useState<EditorSources | null>(null);
  const verticalCanvas = useRef<HTMLCanvasElement>(null);
  const caption=useCaptions(recording.id,captionsEnabled(format)&&!!sources);
  const [captionChoice,setCaptionChoice]=useState(false);
  const [captionDrag,setCaptionDrag]=useState<Point|null>(null);
  const captionFormat=useMemo(()=>captionDrag?withCaptionPosition(format,captionDrag):format,[format,captionDrag]);
  const captionUpdate=useFrameUpdate<Point>(setCaptionDrag);
  useEffect(()=>{captionUpdate.cancel();setCaptionDrag(null);},[format.output,recording.id,playing]);
  function moveCaption(point:Point|null,commit:boolean) {
    if (point && !commit) { captionUpdate.schedule(point); return; }
    captionUpdate.cancel();
    if (commit && point) changeFormat(withCaptionPosition(format,point));
    setCaptionDrag(null);
  }
  const composed=usesComposition(format)&&!!sources,framingEnabled=format.output!=='original'&&format.output!=='horizontal';
  const [mediaDuration, setMediaDuration] = useState(recording.duration), [mediaFps, setMediaFps] = useState(30), [playhead, setPlayhead] = useState(0), [selection, setSelection] = useState<CutRange | null>(null), [cutDraft, setCutDraft] = useState<{ index: number; range: CutRange } | null>(null);
  const [history, setHistory] = useState<CutRange[][]>([recording.cuts || []]), [historyIndex, setHistoryIndex] = useState(0), [assets, setAssets] = useState<{ thumbnails: string[]; waveform: string | null }>({ thumbnails: [], waveform: null }), [shot, setShot] = useState<HTMLCanvasElement | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; success: boolean; file?: string } | null>(null);
  const [exportProgress, setExportProgress] = useState<{ percent: number; stage: string } | null>(null);
  const cuts = history[historyIndex] || [], total = Math.max(.1, mediaDuration || recording.duration || .1), removed = cuts.reduce((sum, cut) => sum + cut.end - cut.start, 0), remaining = Math.max(0, total - removed), frame = 1 / Math.max(1, mediaFps);
  useEffect(() => { void window.desktop.reviewActive(true).catch(error); return () => { void window.desktop.reviewActive(false).catch(error); }; }, []);
  useEffect(() => {
    registerLeaveGuard(async () => {
      if (discarded.current) return true;
      if (busy || loadingEditor) { error(new Error('Espera a que termine la operación antes de salir.')); return false; }
      cancelVideoClick(); video.current?.pause();
      setBusy(true);
      try {
        if (document.fullscreenElement === player.current) await document.exitFullscreen();
        const choice = !recording.saved || title !== recording.title ? await leaveDialog.ask(recording.saved) : 'discard';
        if (!choice) return false;
        if(choice==='save'||recording.saved)await caption.flush();await window.desktop.saveFormat(recording.id, format);
        return await window.desktop.leaveRecording(recording.id, title, choice);
      } catch (reason) { error(reason); return false; }
      finally { setBusy(false); }
    });
    return () => registerLeaveGuard(null);
  });
  const tickCount = Math.min(11, Math.max(5, Math.ceil(total / 12))), ticks = useMemo(() => Array.from({ length: tickCount }, (_, index) => total * index / (tickCount - 1)), [tickCount, total]);
  useEffect(() => window.desktop.onEditorProgress(value => { if (value.id !== recording.id) return; if (value.stage === 'Exportando MP4') setExportProgress({ percent: value.percent, stage: value.stage }); else setProgress({ percent: value.percent, stage: value.stage }); }), [recording.id]);
  useEffect(() => {
    let alive = true; editsReady.current = false;
    setTitle(recording.title); setMediaDuration(recording.duration); setMediaFps(30); setPlayhead(0); setSelection(null); setCutDraft(null); setHistory([recording.cuts || []]); setHistoryIndex(0);
    setFormat(recording.format || defaultFormat()); setFormatHistory([]); setSources(null); setFeedback(null); setExportProgress(null); setSource(''); setAssets({ thumbnails: [], waveform: null }); setLoadingEditor(true); setProgress({ percent: 0, stage: 'Preparando vista previa' });
    void Promise.all([window.desktop.editorProxy(recording.id), window.desktop.editorSources(recording.id).catch(() => null)]).then(([value, independent]) => {
      if (!alive) return;
      setSource(value.url); setMediaFps(value.fps); setAssets(current => ({ ...current, waveform: value.waveform })); setSources(independent);
      if (!independent && recording.format && usesComposition(recording.format)) setFormat({ ...recording.format, output: 'original' });
    }).catch(error).finally(() => { if (alive) { setLoadingEditor(false); editsReady.current = true; } });
    return () => { alive = false; window.clearTimeout(manualSeekTimer.current); };
  }, [recording.id]);
  useEffect(() => { if (!source || !total) return; let alive = true; void makeTimelineAssets(source, total).then(value => { if (alive) setAssets(current => ({ ...current, thumbnails: value })); }).catch(() => {}); return () => { alive = false; }; }, [source, total]);
  useEffect(() => { if (!editsReady.current) return; void window.desktop.saveEdits(recording.id, cuts).then(update).catch(error); }, [cuts, recording.id]);
  useEffect(() => { if (!editsReady.current) return; const timer=window.setTimeout(()=>{void window.desktop.saveFormat(recording.id, format).then(update).catch(error);},150);return()=>window.clearTimeout(timer); }, [format, recording.id]);
  function changeFormat(next: EditorFormat) { try { const valid = normalizeFormat(next, total); if (JSON.stringify(valid) === JSON.stringify(format)) return true; if (valid.output===format.output&&JSON.stringify(activeFraming(valid))!==JSON.stringify(activeFraming(format))) setFormatHistory(past => [...past.slice(-49), format]); setFormat(valid); return true; } catch (reason) { error(reason); return false; } }
  function undoFormat() { let index=formatHistory.length-1;while(index>=0&&formatHistory[index].output!==format.output)index--;const previous=formatHistory[index];if(!previous)return;setFormatHistory(past=>past.filter((_,i)=>i!==index));setFormat(withFraming(format,activeFraming(previous))); }
  function commit(next: CutRange[]) { const normalized = mergeCuts(next); if (normalized.length > 100) { error(new Error('El editor admite hasta 100 tramos eliminados. Restaura o une algunos cortes.')); return; } setHistory(current => [...current.slice(0, historyIndex + 1), normalized]); setHistoryIndex(current => current + 1); }
  function undo() { if (historyIndex > 0) { setHistoryIndex(current => current - 1); setSelection(null); } }
  function redo() { if (historyIndex < history.length - 1) { setHistoryIndex(current => current + 1); setSelection(null); } }
  function seek(seconds: number, keepPlaying = false) {
    const next = clamp(seconds, total);
    const element = video.current;
    if (element && !keepPlaying && !element.paused) element.pause();
    setPlayhead(next);
    if (!element || Math.abs(element.currentTime - next) < .001) return;
    manualSeek.current = next;
    window.clearTimeout(manualSeekTimer.current);
    manualSeekTimer.current = window.setTimeout(() => { manualSeek.current = null; }, 500);
    element.currentTime = next;
  }
  const scrubUpdate = useFrameUpdate<number>(at => seek(at));
  const timelineUpdate = useFrameUpdate<number>(updateTimeline);
  useEffect(() => () => { scrubUpdate.cancel(); timelineUpdate.cancel(); }, [recording.id]);
  function scrubTo(at: number) {
    if (scrubWasPlaying.current !== null) scrubUpdate.schedule(at);
    else seek(at, !video.current?.paused);
  }
  function movePlayback(direction: -1 | 1) { cancelVideoClick(); const element = video.current; if (element) seek(element.currentTime + direction * (element.paused ? frame : 5), !element.paused); }
  function updatePlayback(element: HTMLVideoElement) { if (manualSeek.current !== null && Math.abs(element.currentTime - manualSeek.current) <= .12) { setPlayhead(manualSeek.current); manualSeek.current = null; window.clearTimeout(manualSeekTimer.current); return; } const next = clamp(skipRemovedTime(element.currentTime, cuts), total); if (Math.abs(next - element.currentTime) > .02) element.currentTime = next; setPlayhead(next); }
  function removeSelection() { if (!selection || selection.end - selection.start < .05) return; commit([...cuts, selection]); setSelection(null); }
  function positionClient(clientX: number) { const box = timeline.current?.getBoundingClientRect(); return box ? clamp((clientX - box.left) / box.width * total, total) : 0; }
  function pointerDown(event: React.PointerEvent<HTMLDivElement>) { if (loadingEditor || event.button !== 0) return; event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); const at = positionClient(event.clientX); drag.current = { kind: 'select', start: at, moved: false }; setSelection({ start: at, end: at }); seek(at); }
  function startResize(event: React.PointerEvent, index: number, edge: 'start' | 'end') { event.preventDefault(); event.stopPropagation(); drag.current = { kind: 'resize', index, edge }; setCutDraft({ index, range: { ...cuts[index] } }); }
  function pointerMove(event: React.PointerEvent<HTMLDivElement>) { if (drag.current) timelineUpdate.schedule(event.clientX); }
  function updateTimeline(clientX: number) { const active = drag.current; if (!active) return; const at = positionClient(clientX); if (active.kind === 'select') { active.moved ||= Math.abs(at - active.start) > .06; setSelection({ start: Math.min(active.start, at), end: Math.max(active.start, at) }); seek(at); return; } setCutDraft(current => { if (!current || current.index !== active.index) return current; const previous = cuts[active.index - 1]?.end ?? 0, next = cuts[active.index + 1]?.start ?? total, min = frame; return { ...current, range: active.edge === 'start' ? { ...current.range, start: Math.max(previous, Math.min(current.range.end - min, at)) } : { ...current.range, end: Math.min(next, Math.max(current.range.start + min, at)) } }; }); }
  function pointerEnd(event: React.PointerEvent<HTMLDivElement>) { timelineUpdate.flush(); const active = drag.current; drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); if (!active) return; if (active.kind === 'select') { if (!active.moved) setSelection(null); return; } setCutDraft(current => { if (current) commit(cuts.map((cut, index) => index === current.index ? current.range : cut)); return null; }); }
  useEffect(() => { function keyboard(event: KeyboardEvent) { const node = event.target as HTMLElement | null; if (leaveDialog.open || node?.matches('input, textarea, button, select, summary, [contenteditable="true"]') || loadingEditor) return; if (event.code === 'Space') { event.preventDefault(); if (video.current?.paused) void video.current.play(); else video.current?.pause(); } if (event.key === 'ArrowLeft') { event.preventDefault(); seek(playhead - frame); } if (event.key === 'ArrowRight') { event.preventDefault(); seek(playhead + frame); } if (event.key.toLowerCase() === 'i') setSelection(current => ({ start: current?.start ?? playhead, end: Math.max(current?.end ?? playhead, playhead) })); if (event.key.toLowerCase() === 'o') setSelection(current => ({ start: Math.min(current?.start ?? playhead, playhead), end: playhead })); if (event.key === 'Delete') removeSelection(); if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); undo(); } if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); } } window.addEventListener('keydown', keyboard); return () => window.removeEventListener('keydown', keyboard); });
  async function save() { setBusy(true); try { await caption.flush(); await window.desktop.saveFormat(recording.id, format); update(await window.desktop.save(recording.id, title)); } catch (e) { error(e); } finally { setBusy(false); } }
  async function discard() { setBusy(true); try { if (await window.desktop.discard(recording.id)) { discarded.current = true; back(); } } catch (e) { error(e); } finally { setBusy(false); } }
  async function exportVideo(withoutCaptions=false) {
    if(captionsEnabled(format)&&!caption.document&&!withoutCaptions){setCaptionChoice(true);return;}
    setCaptionChoice(false); setBusy(true); setFeedback(null);
    setExportProgress({ percent: 0, stage: 'Preparando exportación' });
    try{const doc=captionsEnabled(format)&&!withoutCaptions?await caption.flush():caption.document,exportFormat=withoutCaptions?{...format,captionsEnabled:false}:format;await window.desktop.saveFormat(recording.id,format);const config=usesComposition(exportFormat)?await window.desktop.config():null;
      const assets=config?await makePresentationAssets(exportFormat,presentationExportPlan(exportFormat,config.settings.captureResolution,sources||undefined).width,sources||undefined,doc):undefined;
      setExportProgress({ percent: 0, stage: 'Exportando MP4' });
      const file = await window.desktop.exportMp4(recording.id, title, cuts, total, exportFormat, assets);
      setFeedback(file ? { text: `MP4 exportado: ${file}`, success: true, file } : { text: 'Exportación cancelada.', success: false });
    } catch (reason) {
      if (reason instanceof Error && /cancelada/i.test(reason.message)) setFeedback({ text: 'Exportación cancelada.', success: false });
      else error(reason);
    } finally { setBusy(false); setExportProgress(null); }
  }

  function capture() { try { const element = video.current; if (!element?.videoWidth) throw new Error('Espera a que el fotograma termine de cargar.'); element.pause(); const canvas = document.createElement('canvas'); canvas.width = element.videoWidth; canvas.height = element.videoHeight; const context = canvas.getContext('2d'); if (!context) throw new Error('No se pudo preparar el fotograma.'); if (usesComposition(format) && verticalCanvas.current) { if(verticalCanvas.current.dataset.ready!=='true')throw new Error('Espera a que termine de cargar el formato.');canvas.width = verticalCanvas.current.width; canvas.height = verticalCanvas.current.height; context.drawImage(verticalCanvas.current, 0, 0); } else context.drawImage(element, 0, 0); setShot(canvas); } catch (reason) { error(reason); } }
  const displayCuts = cutDraft ? cuts.map((cut, index) => index === cutDraft.index ? cutDraft.range : cut) : cuts, percent = (value: number) => `${value / total * 100}%`;
  return <><Header title="Grabación finalizada" back={back} /><main className={`preview-content${loadingEditor ? ' is-loading' : ''}`}>
    {loadingEditor && <div className="editor-loading">
      <div className="editor-loading-status">
        <span className="editor-loading-icon" aria-hidden="true"><BrandMark /></span>
        <p role="status">{progress.stage}</p>
        <div className="editor-loading-measure">
          {progress.percent > 1 && <progress value={progress.percent} max={100} aria-label="Preparación de la grabación" />}
        </div>
      </div>
    </div>}
    <div className="preview-topbar">
      <div className="preview-heading"><h1>Así quedó tu grabación</h1>{recording.recovered && !recording.saved && <span className="saved-badge">Recuperada</span>}</div>
      <label className="preview-name"><Camera size={18} aria-hidden="true"/><input aria-label="Nombre de grabación" value={title} maxLength={160} disabled={busy} onChange={event => setTitle(event.target.value)} /><Pencil size={15} aria-hidden="true"/></label>
      <div className="preview-actions">
        <button className={`secondary preview-save ${recording.saved && title === recording.title ? 'is-saved' : ''}`} onClick={() => void save()} disabled={busy || (recording.saved && title === recording.title)}>{recording.saved && title === recording.title ? <Check size={17} /> : <Save size={17} />}{recording.saved && title === recording.title ? 'Borrador guardado' : recording.saved ? 'Guardar nombre' : 'Guardar borrador'}</button>
        <button className="primary export-button" disabled={busy || remaining < .1} onClick={() => void exportVideo()}><Download size={17} />{cuts.length ? 'Descargar MP4 editado' : 'Descargar MP4'}</button>
        <details className="preview-more" ref={moreMenu}>
          <summary className="icon-button" role="button" aria-label="Más opciones de grabación"><MoreHorizontal size={20} /></summary>
          <div className="preview-more-menu">
            <button disabled={busy || !source} onClick={() => { closeMore(); capture(); }}><Camera size={16} />Capturar</button>
            <button disabled={busy} onClick={() => { closeMore(); void window.desktop.openFolder(recording.id).catch(error); }}><FolderOpen size={16} />Abrir ubicación</button>
            <button disabled={busy} onClick={() => { closeMore(); again(); }}><RotateCcw size={16} />Grabar otra vez</button>
            <button className="danger" disabled={busy} onClick={() => { closeMore(); void discard(); }}><Trash2 size={16} />Descartar grabación</button>
          </div>
        </details>
      </div>
      <div className="export-feedback">
        {exportProgress && <div className="export-progress">
          <span role="status">{exportProgress.stage}</span>
          {exportProgress.stage === 'Exportando MP4' && <>
            <progress aria-label="Progreso de exportación" max={100} value={exportProgress.percent} />
            <span aria-hidden="true">{exportProgress.percent}%</span>
            <button type="button" className="text-button" aria-label="Cancelar exportación" onClick={() => void window.desktop.cancelExport(recording.id).catch(error)}>Cancelar</button>
          </>}
        </div>}
        {feedback && !exportProgress && <div className="export-complete">
          <p className={feedback.success ? 'export-success' : 'export-cancelled'} role="status">
            {feedback.success && <Check size={15} />}
            <span title={feedback.file}>{feedback.text}</span>
          </p>
          {feedback.file && <button type="button" className="text-button" onClick={() => void window.desktop.revealExport(recording.id).catch(error)}><FolderOpen size={15} />Mostrar archivo</button>}
        </div>}
      </div>
    </div>
    <div ref={inspector.workspace} className="preview-workspace" style={inspector.style}>
    <div ref={player} className={`editor-player ${composed ? 'vertical-mode' : ''} ${controlsVisible ? 'controls-visible' : ''}`} role="group" aria-label="Reproductor de grabación" tabIndex={0} onPointerDownCapture={beginControls} onMouseEnter={showPlayerControls} onMouseMove={showPlayerControls} onMouseLeave={hidePlayerControls} onFocusCapture={event => { if ((event.target as HTMLElement).matches(':focus-visible')) showPlayerControls(); }} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hidePlayerControls(); }}>{source && <video ref={video} className={`final-video ${composed ? 'source-for-vertical' : ''}`} onClick={videoClick} onDoubleClick={videoDoubleClick} crossOrigin="anonymous" src={source} preload="auto" onLoadedMetadata={event => { const seconds = event.currentTarget.duration; if (Number.isFinite(seconds) && seconds > 0) setMediaDuration(seconds); }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onTimeUpdate={event => updatePlayback(event.currentTarget)} onSeeked={event => updatePlayback(event.currentTarget)} onError={() => error(new Error('No se pudo preparar la vista previa. El WebM original sigue disponible.'))} />}
      {source && sources && composed && <VerticalPreview master={video} canvasRef={verticalCanvas} sources={sources} format={captionFormat} captions={caption.document} click={videoClick} doubleClick={videoDoubleClick} fail={error} />}
      {composed&&captionsEnabled(format)&&caption.document&&<CaptionOnVideo canvas={verticalCanvas} document={caption.document} format={captionFormat} time={playhead} paused={!playing} edit={caption.edit} flush={caption.flush} move={moveCaption}/> }
      <div className="player-overlay player-created"><span>Creado</span><time dateTime={recording.createdAt}>{new Date(recording.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</time></div>
      <div className="player-overlay player-control-bar"><div className="editor-transport">
        <button className="icon-button" disabled={!source} aria-label={playing ? 'Retroceder 5 segundos' : 'Retroceder un fotograma'} title={playing ? 'Retroceder 5 segundos' : 'Retroceder un fotograma'} onClick={() => movePlayback(-1)}>{playing ? <Rewind size={18} /> : <StepBack size={18} />}</button>
        <button className="icon-button player-play" disabled={!source} aria-label="Reproducir o pausar" onClick={togglePlayback}>{playing ? <Pause size={20} /> : <Play size={20} />}</button>
        <button className="icon-button" disabled={!source} aria-label={playing ? 'Avanzar 5 segundos' : 'Avanzar un fotograma'} title={playing ? 'Avanzar 5 segundos' : 'Avanzar un fotograma'} onClick={() => movePlayback(1)}>{playing ? <FastForward size={18} /> : <StepForward size={18} />}</button>
        <strong className="player-clock">{duration(playhead)} / {duration(total)}</strong>
      </div>
      <input className="player-progress" type="range" aria-label="Posición de reproducción" aria-valuetext={`${duration(playhead)} de ${duration(total)}`} min={0} max={total} step={frame} value={Math.min(total, playhead)} disabled={!source} style={{ '--played': `${Math.min(100, playhead / total * 100)}%` } as React.CSSProperties} onPointerDown={() => { cancelVideoClick(); scrubWasPlaying.current = !video.current?.paused; video.current?.pause(); }} onPointerUp={finishScrub} onPointerCancel={finishScrub} onLostPointerCapture={finishScrub} onChange={event => scrubTo(Number(event.currentTarget.value))} />
      <button className="icon-button player-fullscreen" disabled={!source} aria-label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'} onClick={() => void toggleFullscreen()}>{fullscreen ? <Minimize size={20} /> : <Maximize size={20} />}</button>
      </div>
      <div className="player-overlay player-stats"><span>Duración <strong>{duration(total)}</strong></span><span>Tamaño <strong>{bytes(recording.size)}</strong></span></div>
    </div>
    <InspectorDivider width={inspector.width} resize={inspector.resize}/>
    <FormatPanel value={format} change={changeFormat} available={!!sources} tracking={!!sources?.cursor.length} disabled={busy || loadingEditor} captionControls={supportsCaptions(format)?<CaptionControls {...caption} format={format} movePosition={point=>changeFormat(withCaptionPosition(format,point))} style={captionAppearance(format)} changeStyle={captionStyle=>changeFormat({...format,captionStyle,captionsEnabled:true})} active={captionsEnabled(format)} toggle={()=>changeFormat({...format,captionsEnabled:!captionsEnabled(format)})}/>:undefined} captionSummary={captionSummary(caption.state,captionsEnabled(format))}/>
    </div>
    <section className="timeline-editor" aria-label="Editor de cortes"><div className="trim-heading"><span><Scissors size={17} />Línea de tiempo avanzada</span><small>{cuts.length ? `Los cortes se guardan automáticamente · ${cuts.length}/100.` : `Arrastra para seleccionar un tramo · ${mediaFps.toFixed(mediaFps % 1 ? 2 : 0)} FPS.`}</small><div className="trim-actions"><button className="secondary danger-action" disabled={busy || !selection || selection.end - selection.start < frame} onClick={removeSelection}><Trash2 size={15} />Eliminar tramo</button><button className="text-button" disabled={busy || historyIndex === 0} onClick={undo}><Undo2 size={15} />Deshacer</button><button className="text-button" disabled={busy || historyIndex === history.length - 1} onClick={redo}><Redo2 size={15} />Rehacer</button>{selection && <button className="text-button" onClick={() => setSelection(null)}><X size={15} />Cancelar</button>}</div></div><div className="timeline-ruler">{ticks.map(tick => <span key={tick} style={{ left: percent(tick) }}>{preciseTime(tick)}</span>)}</div><div ref={timeline} className="visual-timeline advanced" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}><div className="timeline-thumbnails" aria-hidden="true">{assets.thumbnails.map((image, index) => <img src={image} key={index} alt="" draggable={false} />)}</div>{assets.waveform && <img className="waveform-image" src={assets.waveform} alt="Forma de onda del audio" />}{displayCuts.map((cut, index) => <div className="removed-range" key={`${cut.start}-${cut.end}`} style={{ left: percent(cut.start), width: percent(cut.end - cut.start) }}><button type="button" className="restore-cut" aria-label={`Restaurar corte ${index + 1}`} onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); commit(cuts.filter((_, item) => item !== index)); }}><span>Eliminado</span></button><button type="button" className="cut-handle cut-handle-start" aria-label={`Ajustar inicio del corte ${index + 1}`} onPointerDown={event => startResize(event, index, 'start')} /><button type="button" className="cut-handle cut-handle-end" aria-label={`Ajustar final del corte ${index + 1}`} onPointerDown={event => startResize(event, index, 'end')} /></div>)}{selection && selection.end - selection.start >= frame && <div className="selected-range" style={{ left: percent(selection.start), width: percent(selection.end - selection.start) }} />}<b className="playhead" style={{ left: percent(playhead) }} /></div>
      {framingEnabled && sources && <FramingTimeline key={`${recording.id}-${format.output}`} value={format} change={changeFormat} undo={undoFormat} canUndo={formatHistory.some(previous=>previous.output===format.output)} total={total} frame={frame} time={playhead} cursor={sources.cursor} seek={at => { setSelection(null); seek(at); }} disabled={busy || loadingEditor} videoSelected={!!selection} />}
      <div className="timeline-help"><span>{selection && selection.end - selection.start >= frame ? `Selección: ${preciseTime(selection.start)} – ${preciseTime(selection.end)} · se quitarán ${preciseTime(selection.end - selection.start)}` : cuts.length ? `${cuts.length} corte${cuts.length > 1 ? 's' : ''} guardado${cuts.length > 1 ? 's' : ''}.` : 'Selecciona con el mouse o usa I/O y las flechas para avanzar por fotograma.'}</span><strong>Resultado: {preciseTime(remaining)}</strong></div>{selection && <div className="precise-selection"><label>Inicio<input type="number" min="0" max={selection.end} step={frame} value={selection.start.toFixed(3)} onChange={event => setSelection({ ...selection, start: clamp(Number(event.target.value), selection.end) })} /></label><label>Final<input type="number" min={selection.start} max={total} step={frame} value={selection.end.toFixed(3)} onChange={event => setSelection({ ...selection, end: clamp(Number(event.target.value), total) })} /></label></div>}
      {cuts.length > 0 && <div className="cut-list">{cuts.map((cut, index) => <div className="cut-item" key={`${cut.start}-${cut.end}`}><span>Corte {index + 1}</span><strong>{preciseTime(cut.start)} – {preciseTime(cut.end)}</strong><button className="icon-button" type="button" aria-label={`Restaurar corte ${index + 1}`} onClick={() => commit(cuts.filter((_, item) => item !== index))}><RotateCcw size={14} /></button></div>)}</div>}
    </section>
    </main>{captionChoice&&<CaptionExportChoice close={()=>setCaptionChoice(false)} without={()=>void exportVideo(true)}/ >}{leaveDialog.dialog}{shot && <ScreenshotCrop image={shot} close={() => setShot(null)} fail={error} copy={async value => { setBusy(true); try { if (await window.desktop.copyScreenshot(value)) { setFeedback({ text: 'Captura copiada al portapapeles', success: true }); setShot(null); } } finally { setBusy(false); } }} />}</>;
}
