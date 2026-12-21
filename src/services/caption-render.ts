import { captionTextBox } from '../../shared/caption-geometry';
import { progressivePages, captionWords, type CaptionFrame } from '../../shared/caption-words';
import { captionAt, captionColor, captionOutline, captionAppearance, captionFont, captionZone, captionsEnabled, wrapCaption, type CaptionCue, type CaptionDocument, type CaptionPlan, type CaptionLines } from '../../shared/captions';
import type { EditorFormat } from '../../shared/reframe';

interface RenderFrame {
  frame: CaptionFrame;
  fullWidths: number[];
  visibleWidths: number[];
}

interface CueLayout {
  pages: string[][];
  measure: (text: string) => number;
  words: ReturnType<typeof captionWords>;
  progressive?: RenderFrame[];
  single?: RenderFrame[];
}

interface TextLayout {
  measure: (text: string) => number;
  availableWidth: number;
  cues: WeakMap<CaptionCue, CueLayout>;
  plan?: CaptionPlan;
}

type CaptionZone = ReturnType<typeof captionZone>;
const fonts = new Map<number, Promise<FontFace[]>>();
let layouts = new WeakMap<CaptionDocument, Map<string, TextLayout>>();

export function loadCaptionFont(weight = 600) {
  let promise = fonts.get(weight);
  if (!promise) {
    promise = document.fonts.load(`${weight} 44px "${captionFont}"`).then(fonts => {
      layouts = new WeakMap();
      return fonts;
    });
    fonts.set(weight, promise);
  }
  return promise;
}

function textLayout(doc: CaptionDocument, zone: CaptionZone, weight: number): TextLayout {
  let sizes = layouts.get(doc);
  if (!sizes) { sizes = new Map(); layouts.set(doc, sizes); }
  const availableWidth = zone.width - 24 * zone.scale;
  const key = `${availableWidth}/${zone.fontSize}/${weight}`;
  const previous = sizes.get(key);
  if (previous) {
    sizes.delete(key);
    sizes.set(key, previous);
    return previous;
  }
  const context = document.createElement('canvas').getContext('2d')!;
  context.font = `${weight} ${zone.fontSize}px "${captionFont}"`;
  const next: TextLayout = { availableWidth, measure: text => context.measureText(text).width, cues: new WeakMap() };
  if (sizes.size >= 6) sizes.delete(sizes.keys().next().value!);
  sizes.set(key, next);
  return next;
}

function cueLayout(layout: TextLayout, cue: CaptionCue): CueLayout {
  const previous = layout.cues.get(cue);
  if (previous) return previous;
  const widths = new Map<string, number>();
  const measure = (text: string) => {
    const previous = widths.get(text);
    if (previous !== undefined) return previous;
    const width = layout.measure(text);
    widths.set(text, width);
    return width;
  };
  const next = { measure, pages: wrapCaption(cue.text, measure, layout.availableWidth), words: captionWords(cue) };
  layout.cues.set(cue, next);
  return next;
}

function renderFrames(cue: CaptionCue, layout: CueLayout, single: boolean): RenderFrame[] {
  const field = single ? 'single' : 'progressive';
  return layout[field] ??= progressivePages(cue, layout.pages, single).map(frame => ({
    frame,
    fullWidths: frame.fullLines.map(layout.measure),
    visibleWidths: frame.lines.map(layout.measure),
  }));
}

export function captionPlan(doc: CaptionDocument, format: EditorFormat, width: number): CaptionPlan {
  const layout = textLayout(doc, captionZone(format, width), captionAppearance(format).weight);
  return layout.plan ??= {
    revision: doc.revision,
    entries: doc.cues.map((cue): CaptionLines => {
      const prepared = cueLayout(layout, cue);
      return {
        id: cue.id,
        pages: prepared.pages,
        widths: prepared.pages.map(page => page.map(prepared.measure)),
        wordWidths: prepared.words.map(word => prepared.measure(word.text)),
        revealWidths: renderFrames(cue, prepared, false).map(frame => frame.visibleWidths),
      };
    }),
  };
}

export function captionPreviewAt(doc: CaptionDocument, format: EditorFormat, time: number, width: number) {
  const cue = captionAt(doc.cues, time);
  if (!cue) return null;
  const style = captionAppearance(format), zone = captionZone(format, width);
  const layout = cueLayout(textLayout(doc, zone, style.weight), cue);
  const visible = renderFrames(cue, layout, style.reveal === 'word').find(({ frame }) => time >= frame.start && time < frame.end);
  if (!visible) return null;
  const y = zone.y + (zone.height - visible.frame.lines.length * zone.lineHeight) / 2;
  return { ...visible, cue, zone, style, y, measure: layout.measure, active: layout.words[visible.frame.count - 1].text };
}

export function paintCaptions(ctx: CanvasRenderingContext2D, format: EditorFormat, time: number, width: number, doc?: CaptionDocument | null) {
  if (!doc || !captionsEnabled(format)) return;
  const visible = captionPreviewAt(doc, format, time, width);
  if (!visible) return;
  const { cue, frame, fullWidths, visibleWidths, zone, style, y, measure, active } = visible;
  const scale = zone.scale;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, (time-cue.start)/.08, (cue.end-time)/.08));
  ctx.font = `${style.weight} ${zone.fontSize}px "${captionFont}"`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const box = style.background && captionTextBox(zone, y, fullWidths, visibleWidths);
  if (box) {
    ctx.save();
    ctx.globalAlpha *= style.opacity;
    ctx.fillStyle = style.backgroundColor;
    ctx.beginPath();
    ctx.roundRect(box.x-12*scale, box.y-6*scale, box.width+24*scale, box.height+12*scale, 8*scale);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = captionColor(format);
  ctx.shadowColor = style.shadow ? (ctx.fillStyle === '#ffffff' ? '#0009' : '#fff8') : 'transparent';
  ctx.shadowBlur = style.shadow ? 2*scale : 0;
  const outline = captionOutline(format, width);
  ctx.strokeStyle = ctx.fillStyle === '#ffffff' ? '#000' : '#fff';
  ctx.lineWidth = outline * 2;
  ctx.lineJoin = 'round';
  frame.lines.forEach((line, index) => {
    const x = zone.x + (zone.width - fullWidths[index]) / 2;
    const top = y + index * zone.lineHeight;
    if (outline) ctx.strokeText(line, x, top);
    ctx.fillText(line, x, top);
    if (style.reveal === 'accent' && line.endsWith(active)) {
      ctx.save();
      ctx.fillStyle = style.accent;
      ctx.fillText(active, x + measure(line.slice(0, -active.length)), top);
      ctx.restore();
    }
  });
  ctx.restore();
}
