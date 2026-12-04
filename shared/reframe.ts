export type FrameMode = 'fixed' | 'follow' | 'fit';
export interface Point { x: number; y: number }
export interface CursorSample extends Point { time: number }
export interface FrameRange { id: string; start: number; end: number; mode: FrameMode; center: Point }
export interface EditorFormat { output: 'original' | 'vertical'; cameraShare: 30 | 50; base: FrameMode; ranges: FrameRange[] }
export interface ReframeSources {
  version: 1; duration: number; screen: { width: number; height: number }; camera: { width: number; height: number };
  crop: { x: number; y: number; width: number; height: number }; mirror: boolean; cursor: CursorSample[]; fps?: number; container?: 'webm' | 'mp4';
}
export interface EditorSources extends ReframeSources { screenUrl: string; cameraUrl: string }
export const frameNames: Record<FrameMode, string> = { fixed: 'Fijo', follow: 'Seguir', fit: 'Mostrar todo' };
export const defaultFormat = (): EditorFormat => ({ output: 'original', cameraShare: 30, base: 'fit', ranges: [] });
export const unit = (n: number) => Math.max(0, Math.min(1, n));
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const mode = (v: unknown): v is FrameMode => v === 'fixed' || v === 'follow' || v === 'fit';
const bounded = (v: unknown, low: number, high: number): v is number => finite(v) && v >= low && v <= high;
function validPoint(p: Point) { return p && bounded(p.x,0,1) && bounded(p.y,0,1); }
function validTimes(start: unknown, end: unknown, duration: number): boolean { return bounded(start,0,duration-.001) && bounded(end,0,duration+.001) && Math.min(end,duration)-start>=.001; }
// Accept 35 only to migrate existing drafts to the replacement 50/50 layout.
function validFormatHeader(v: EditorFormat) { return v && ['original','vertical'].includes(v.output) && [30,35,50].includes(v.cameraShare) && mode(v.base) && Array.isArray(v.ranges) && v.ranges.length<=100; }
function parseFrameRange(r: FrameRange, duration: number): FrameRange {
  if (!r || typeof r.id !== 'string' || !/^[\w-]{1,80}$/.test(r.id) || !validTimes(r.start,r.end,duration) || !mode(r.mode) || !validPoint(r.center)) throw new Error('El tramo de encuadre no es válido.');
  return { id:r.id,start:r.start,end:Math.min(duration,r.end),mode:r.mode,center:{x:r.center.x,y:r.center.y} };
}
function validateOrdering(ranges: FrameRange[]) {
  const ids=new Set<string>();let end=0;
  for (const r of ranges) { if(ids.has(r.id)||r.start<end-.00001) throw new Error('Los encuadres se superponen o tienen identificadores repetidos.');ids.add(r.id);end=r.end; }
}
export function normalizeFormat(input: unknown, duration: number): EditorFormat {
  if (input === undefined || input === null) return defaultFormat();
  const value = input as EditorFormat;
  if (!validFormatHeader(value)) throw new Error('El formato de edición no es válido.');
  const ranges=value.ranges.map(r=>parseFrameRange(r,duration)).sort((a,b)=>a.start-b.start);validateOrdering(ranges);
  return { output: value.output, cameraShare: value.cameraShare === 30 ? 30 : 50, base: value.base, ranges };
}
export function assignFrameRange(edit: EditorFormat, next: FrameRange, removeId?: string): EditorFormat {
  const ranges: FrameRange[] = [];
  const usedIds = new Set([...edit.ranges.map(r => r.id), next.id]);
  let suffix = 0;
  const tailId = () => { let id: string; do { id = `${next.id.slice(0,60)}-tail-${suffix++}`; } while (usedIds.has(id)); usedIds.add(id); return id; };
  for (const old of edit.ranges) {
    if (old.id === removeId) continue;
    if (old.end <= next.start || old.start >= next.end) { ranges.push(old); continue; }
    if (old.start < next.start) ranges.push({ ...old, end: next.start });
    if (old.end > next.end) ranges.push({ ...old, start: next.end, id: old.start < next.start ? tailId() : old.id });
  }
  ranges.push(next);
  return { ...edit, ranges: ranges.sort((a, b) => a.start - b.start) };
}
export function frameSegments(edit: EditorFormat, duration: number): FrameRange[] {
  const result: FrameRange[] = []; let start = 0;
  const base = (end: number): FrameRange => ({ id: `base-${start}`, start, end, mode: edit.base, center: { x: .5, y: .5 } });
  for (const r of edit.ranges) { if (r.start > start) result.push(base(r.start)); result.push(r); start = r.end; }
  if (start < duration) result.push(base(duration));
  return result;
}
export function cursorAt(points: CursorSample[], time: number): Point {
  if (!points.length) return { x: .5, y: .5 };
  let low = 0, high = points.length - 1;
  while (low < high) { const middle = Math.ceil((low + high) / 2); if (points[middle].time <= time) low = middle; else high = middle - 1; }
  const a = points[low], b = points[Math.min(points.length - 1, low + 1)], weight = b.time > a.time ? unit((time - a.time) / (b.time - a.time)) : 0;
  return { x: a.x + (b.x - a.x) * weight, y: a.y + (b.y - a.y) * weight };
}
export function framingAt(edit: EditorFormat, points: CursorSample[], time: number, duration: number) {
  const list = frameSegments(edit, duration), index = Math.max(0, list.findIndex(r => time >= r.start && time < r.end)), active = time >= duration ? list.at(-1)! : list[index];
  const point = (r: FrameRange): Point => r.mode === 'follow' ? cursorAt(points, time) : r.center;
  const target = { ...point(active), fit: active.mode === 'fit' ? 1 : 0 };
  if (index === 0 || time >= duration) return target;
  const previous = list[index - 1], fraction = unit((time - active.start) / Math.min(.35, active.end - active.start));
  if (fraction >= 1) return target;
  const amount = fraction * fraction * (3 - 2 * fraction), from = point(previous), oldFit = previous.mode === 'fit' ? 1 : 0;
  return { x: from.x + (target.x - from.x) * amount, y: from.y + (target.y - from.y) * amount, fit: oldFit + (target.fit - oldFit) * amount };
}
export function verticalSize(width: number, share: EditorFormat['cameraShare']) {
  const w = Math.max(18, Math.round(width / 18) * 18), height = w / 9 * 16, cameraHeight = Math.round(height * share / 100 / 2) * 2;
  return { width: w, height, cameraHeight, screenHeight: height - cameraHeight };
}
export function fillRect(width: number, height: number, outputWidth: number, outputHeight: number, center: Point) {
  const scale = Math.max(outputWidth / width, outputHeight / height), w = outputWidth / scale, h = outputHeight / scale;
  return { x: Math.max(0, Math.min(width - w, unit(center.x) * width - w / 2)), y: Math.max(0, Math.min(height - h, unit(center.y) * height - h / 2)), width: w, height: h };
}
export function normalizeSources(input: unknown, duration: number): ReframeSources {
  const s = input as ReframeSources;
  if (!validSourceHeader(s) || !Array.isArray(s.cursor) || s.cursor.length>120000 || ![undefined,'webm','mp4'].includes(s.container)) throw new Error('Las fuentes del formato vertical no son válidas.');
  const cursor=normalizeCursor(s.cursor,duration);
  return { version: 1, duration, screen: { ...s.screen }, camera: { ...s.camera }, crop: { ...s.crop }, mirror: s.mirror, cursor, fps: finite(s.fps) ? Math.min(60, Math.max(1,s.fps)) : 30, container: s.container || 'webm' };
}
function validDimensions(v: ReframeSources['screen']) { return v && [v.width,v.height].every(n=>Number.isInteger(n)&&bounded(n,2,16384)); }
function validSourceCrop(crop: ReframeSources['crop']) { return crop && validPoint(crop) && bounded(crop.width,.00001,1) && bounded(crop.height,.00001,1) && crop.x+crop.width<=1.001 && crop.y+crop.height<=1.001; }
function validSourceHeader(s: ReframeSources) { return s && s.version===1 && validDimensions(s.screen) && validDimensions(s.camera) && typeof s.mirror==='boolean' && validSourceCrop(s.crop); }
function normalizeCursor(points: CursorSample[], duration: number) {
  let last=0;
  return points.map(p=> { if(!p||!bounded(p.time,last,duration+.25)||!validPoint(p)) throw new Error('La trayectoria del cursor no es válida.');last=p.time;return {time:p.time,x:p.x,y:p.y}; });
}
