import type { CameraFrame } from '../../shared/camera-frames';
import type { Settings } from '../../shared/types';

export type FrameContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface FrameRect { x: number; y: number; size: number }
export type PaintCamera = (context: FrameContext, rect: FrameRect) => void;
const tau = Math.PI * 2;
const systemTheme = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
export const darkCameraFrame = (theme: Settings['theme']) => theme === 'dark' || (theme === 'system' && !!systemTheme?.matches);

function circle(ctx: FrameContext, x: number, y: number, radius: number) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, radius), 0, tau); }
function stroke(ctx: FrameContext, radius: number, color: string, width: number, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha; circle(ctx, 64, 64, radius); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.restore();
}
function ring(ctx: FrameContext, outer: number, inner: number, fill: string | CanvasGradient) {
  const path = new Path2D(); path.arc(64, 64, outer, 0, tau); path.closePath(); path.moveTo(64 + inner, 64); path.arc(64, 64, inner, 0, tau, true); path.closePath();
  ctx.fillStyle = fill; ctx.fill(path, 'evenodd');
}
function gradientStops(gradient: CanvasGradient, stops: [number, string][]) { for (const [offset, color] of stops) gradient.addColorStop(offset, color); return gradient; }

function ease(t: number) {
  let low = 0, high = 1, s = t;
  for (let i = 0; i < 9; i++) {
    const x = 3 * .42 * (1 - s) ** 2 * s + 3 * .58 * (1 - s) * s * s + s ** 3;
    if (x < t) low = s; else high = s;
    s = (low + high) / 2;
  }
  return 3 * (1 - s) * s * s + s ** 3;
}
type Keyframe = readonly [number, number, number];
const heartbeat: Keyframe[] = [[0, 1, .35], [.08, 1, .35], [.15, 1.025, .78], [.23, 1, .35], [.31, 1.045, .88], [.45, 1, .35], [1, 1, .35]];
const rippleOne: Keyframe[] = [[0, 1, 0], [.08, 1, 0], [.15, 1.025, .55], [.4, 1.14, 0], [1, 1.14, 0]];
const rippleTwo: Keyframe[] = [[0, 1, 0], [.24, 1, 0], [.31, 1.025, .55], [.58, 1.14, 0], [1, 1.14, 0]];
function interpolate(frames: Keyframe[], phase: number) {
  const end = frames.findIndex(frame => frame[0] >= phase);
  const a = frames[Math.max(0, end - 1)], b = frames[Math.max(0, end)];
  const t = a === b ? 0 : ease((phase - a[0]) / (b[0] - a[0]));
  return { scale: a[1] + (b[1] - a[1]) * t, alpha: a[2] + (b[2] - a[2]) * t };
}

export function cameraPortrait(frame: CameraFrame): FrameRect {
  if (frame === 'glass') return { x: 8.96, y: 8.96, size: 110.08 };
  if (frame === 'bubble') return { x: 4.48, y: 4.48, size: 119.04 };
  return { x: 6.4, y: frame === 'floating' ? 3.4 : 6.4, size: 115.2 };
}

/** One painter for settings samples, the floating camera, and recorded frames. */
export class CameraFramePainter {
  private layer: OffscreenCanvas | null = null;
  private layerContext: OffscreenCanvasRenderingContext2D | null = null;
  private bubbleTextures: { pixels: number; base: OffscreenCanvas; light: OffscreenCanvas } | null = null;
  private surface(size: number) {
    const pixels = Math.max(1, Math.ceil(size));
    if (!this.layer) { this.layer = new OffscreenCanvas(pixels, pixels); this.layerContext = this.layer.getContext('2d'); }
    if (this.layer.width !== pixels || this.layer.height !== pixels) { this.layer.width = pixels; this.layer.height = pixels; }
    if (!this.layerContext) throw new Error('No se pudo preparar el marco de cámara.');
    this.layerContext.resetTransform(); this.layerContext.clearRect(0, 0, pixels, pixels);
    return { canvas: this.layer, ctx: this.layerContext, pixels };
  }
  draw(ctx: FrameContext, frame: CameraFrame, bounds: FrameRect, time: number, paint: PaintCamera, dark = false) {
    const portrait = cameraPortrait(frame), k = bounds.size / 128;
    const photo = { x: bounds.x + portrait.x * k, y: bounds.y + portrait.y * k, size: portrait.size * k };
    ctx.save();
    if (frame === 'normal' || frame === 'floating' || frame === 'pulse') this.shadow(ctx, photo, frame);
    if (frame === 'feather') this.feather(ctx, bounds, paint);
    else { ctx.save(); circle(ctx, photo.x + photo.size / 2, photo.y + photo.size / 2, photo.size / 2); ctx.clip(); paint(ctx, photo); ctx.restore(); }
    ctx.translate(bounds.x, bounds.y); ctx.scale(k, k);
    this.border(ctx, frame, time, bounds.size, dark);
    ctx.restore();
  }
  private shadow(ctx: FrameContext, photo: FrameRect, frame: CameraFrame) {
    const k = photo.size / 115.2;
    ctx.save(); ctx.shadowColor = frame === 'floating' ? '#29354438' : '#1f29352c';
    ctx.shadowBlur = (frame === 'floating' ? 12 : 5) * k; ctx.shadowOffsetY = (frame === 'floating' ? 7 : 2) * k;
    circle(ctx, photo.x + photo.size / 2, photo.y + photo.size / 2, photo.size / 2); ctx.fillStyle = '#8695a2'; ctx.fill(); ctx.restore();
  }
  private feather(ctx: FrameContext, bounds: FrameRect, paint: PaintCamera) {
    const { canvas, ctx: layer, pixels } = this.surface(bounds.size), k = pixels / 128;
    const photo = cameraPortrait('feather'), center = pixels / 2, radius = photo.size * k / 2;
    layer.save(); paint(layer, { x: photo.x * k, y: photo.y * k, size: photo.size * k });
    const mask = gradientStops(layer.createRadialGradient(center, center, 0, center, center, radius), [[0, '#000'], [.66, '#000'], [.76, '#000d'], [.89, '#0005'], [1, '#0000']]);
    layer.globalCompositeOperation = 'destination-in'; layer.fillStyle = mask; layer.fillRect(0, 0, pixels, pixels); layer.restore();
    ctx.drawImage(canvas, bounds.x, bounds.y, bounds.size, bounds.size);
  }
  private border(ctx: FrameContext, frame: CameraFrame, time: number, pixels: number, dark: boolean) {
    switch (frame) {
      case 'normal': stroke(ctx, 56.6, '#fff', 2); break;
      case 'floating': ctx.save(); ctx.translate(0, -3); stroke(ctx, 57.1, '#ffffffd9', 1); ctx.restore(); break;
      case 'glass': this.glass(ctx, time); break;
      case 'trazo': this.trazo(ctx, time); break;
      case 'pulse': this.pulse(ctx, time, dark); break;
      case 'bubble': this.bubble(ctx, time, pixels); break;
      case 'water': this.water(ctx, time); break;
      case 'feather': break;
    }
  }
  private glass(ctx: FrameContext, time: number) {
    const base = gradientStops(ctx.createLinearGradient(12, 0, 116, 128), [[0, '#ffffffec'], [.27, '#b8c8d55e'], [.45, '#ffffffa3'], [.71, '#7d929b85'], [.9, '#ffffffd4'], [1, '#fff']]);
    ring(ctx, 60.16, 53.16, base);
    const light = gradientStops(ctx.createConicGradient(-Math.PI / 2 + 25 * Math.PI / 180 + time % 12000 / 12000 * tau, 64, 64), [[0, '#fff0'], [22 / 360, '#fff'], [52 / 360, '#fff0'], [160 / 360, '#fff0'], [183 / 360, '#fff9'], [205 / 360, '#fff0'], [1, '#fff0']]);
    ring(ctx, 60.16, 56.16, light); stroke(ctx, 59.66, '#a8bbc37a', 1);
  }
  private trazo(ctx: FrameContext, time: number) {
    stroke(ctx, 57.6, '#b2bac54d', 1);
    const rotation = -Math.PI / 6 + time % 13000 / 13000 * tau;
    for (const [start, end, color] of [[0, 70, '#fc654b'], [170, 265, '#343a44']] as const) {
      ctx.beginPath(); ctx.arc(64, 64, 57.5, rotation + start / 360 * tau, rotation + end / 360 * tau); ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }
  private pulse(ctx: FrameContext, time: number, dark: boolean) {
    const phase = time % 7200 / 7200, color = dark ? '#d2dce5' : '#879bab';
    for (const [frames, width] of [[heartbeat, 2], [rippleOne, 1.4], [rippleTwo, 1.4]] as const) {
      const value = interpolate(frames, phase); stroke(ctx, 58.24 * value.scale, color, width, value.alpha);
    }
  }
  private bubble(ctx: FrameContext, time: number, size: number) {
    const phase = time % 11000 / 11000;
    const shape = interpolate([[0, 1, 1], [.35, 1.012, .992], [.7, .993, 1.01], [1, 1, 1]], phase);
    const texture = this.bubbleTexture(size);
    ctx.save(); ctx.translate(64, 64); ctx.scale(shape.scale, shape.alpha); ctx.drawImage(texture.base, -64, -64, 128, 128);
    ctx.save(); ctx.rotate(time % 22000 / 22000 * tau); ctx.drawImage(texture.light, -64, -64, 128, 128); ctx.restore();
    circle(ctx, 0, 0, 61.2); ctx.strokeStyle = '#c2cddd75'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  }
  private bubbleTexture(size: number) {
    const pixels = Math.max(1, Math.ceil(size));
    if (this.bubbleTextures?.pixels === pixels) return this.bubbleTextures;
    const texture = (light: boolean) => {
      const canvas = new OffscreenCanvas(pixels, pixels), layer = canvas.getContext('2d');
      if (!layer) throw new Error('No se pudo preparar Bubble.');
      layer.scale(pixels / 128, pixels / 128); circle(layer, 64, 64, 61.44); layer.clip();
      layer.fillStyle = light
        ? gradientStops(layer.createConicGradient(-Math.PI / 2 + 40 / 360 * tau, 64, 64), [[0, '#fff0'], [.05, '#fff'], [50 / 360, '#fff0'], [.5, '#fff0'], [205 / 360, '#ffffffc7'], [237 / 360, '#fff0'], [1, '#fff0']])
        : gradientStops(layer.createConicGradient(-Math.PI / 2 + 20 / 360 * tau, 64, 64), [[0, '#d5c9e7b3'], [.2, '#a8d6dfc9'], [.4, '#e2e5c6ba'], [.6, '#d5bdd5b8'], [.8, '#bed5ecbf'], [1, '#d5c9e7b3']]);
      layer.fillRect(0, 0, 128, 128);
      layer.globalCompositeOperation = 'destination-in';
      layer.fillStyle = gradientStops(layer.createRadialGradient(64, 64, 0, 64, 64, 61.44), [[0, '#0000'], [.91, '#0000'], [.935, '#0009'], [.9756, '#000'], [1, '#0006']]);
      layer.fillRect(0, 0, 128, 128); return canvas;
    };
    this.bubbleTextures = { pixels, base: texture(false), light: texture(true) }; return this.bubbleTextures;
  }
  private water(ctx: FrameContext, time: number) {
    const phase = time / 1000, outer = new Path2D(), inner = new Path2D();
    for (let i = 0; i <= 144; i++) {
      const angle = i / 144 * tau, wave = Math.sin(angle * 4 + phase * .65), ripple = Math.sin(angle * 6 - phase * .36);
      const a = 60 + 1.65 * wave + .65 * ripple, b = 55 + 1.15 * wave + .45 * ripple;
      const x = Math.cos(angle), y = Math.sin(angle);
      if (i) { outer.lineTo(64 + x * a, 64 + y * a); inner.lineTo(64 + x * b, 64 + y * b); }
      else { outer.moveTo(64 + x * a, 64 + y * a); inner.moveTo(64 + x * b, 64 + y * b); }
    }
    outer.closePath(); inner.closePath(); const band = new Path2D(outer); band.addPath(inner);
    const color = gradientStops(ctx.createLinearGradient(0, 0, 128, 128), [[0, '#dbf4faeb'], [.3, '#86bdcfbf'], [.58, '#cceef1e0'], [.82, '#7fadc6cc'], [1, '#def4eff0']]);
    ctx.fillStyle = color; ctx.fill(band, 'evenodd'); ctx.strokeStyle = '#ffffffc2'; ctx.lineWidth = 1.1; ctx.stroke(outer);
    ctx.strokeStyle = '#8eb9ca9c'; ctx.lineWidth = .8; ctx.stroke(inner);
  }
}

/** The same neutral silhouette is used for every sample; never a live device. */
export const paintCameraAvatar: PaintCamera = (ctx, rect) => {
  const { x, y, size } = rect;
  ctx.fillStyle = gradientStops(ctx.createLinearGradient(x, y, x + size, y + size), [[0, '#edf1f3'], [1, '#c3cfd7']]); ctx.fillRect(x, y, size, size);
  ctx.fillStyle = gradientStops(ctx.createLinearGradient(x, y, x + size, y + size), [[0, '#9daeb8'], [1, '#879aa6']]);
  ctx.beginPath(); ctx.ellipse(x + size * .5, y + size * .365, size * .135, size * .145, 0, 0, tau); ctx.fill();
  ctx.fillStyle = gradientStops(ctx.createLinearGradient(x, y, x + size, y + size), [[0, '#8da1ae'], [1, '#718994']]);
  ctx.beginPath(); ctx.ellipse(x + size * .5, y + size * .855, size * .345, size * .295, 0, 0, tau); ctx.fill(); ctx.fillRect(x + size * .155, y + size * .855, size * .69, size * .2);
};
