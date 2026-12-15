import {captionsEnabled} from '../../shared/captions';
import {writeSubtitleAssets} from './caption-export';
import { dialog } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import ffmpegStatic from 'ffmpeg-static';
import type { CutRange, Recording, Settings } from '../../shared/types';
import { validTitle, type RecordingStore } from './storage';
import { keptSegments, normalizeCuts } from './cuts';
import { normalizedAudioFilter } from './audio-level';
import { normalizeFormat } from '../../shared/reframe';
import { cropCommands, verticalGraph } from './vertical-export';
import {presentationExportPlan} from '../../shared/presentation-quality';
import {presentationGraph,presentationInputs,writePresentationAssets} from './presentation-export';

function ffmpegPath() {
  if (!ffmpegStatic) throw new Error('El conversor MP4 no está disponible.');
  return ffmpegStatic.replace('app.asar', 'app.asar.unpacked');
}
function safeFilename(title: string) {
  const cleaned = title.replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '').slice(0, 120) || 'Grabación';
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(cleaned) ? `Video ${cleaned}` : cleaned;
}
function run(args: string[], duration: number, progress?: (percent: number) => void, signal?: AbortSignal, cwd?: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(ffmpegPath(), args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], cwd });
    let stderr = '';
    let canceled = false;
    const abort = () => { canceled = true; child.kill(); };
    if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true });
    child.stderr.on('data', chunk => {
      const text = chunk.toString(); stderr = (stderr + text).slice(-12000);
      const values = [...text.matchAll(/out_time_(?:ms|us)=(\d+)/g)];
      if (values.length && duration > 0) progress?.(Math.min(99, Math.round(Number(values.at(-1)![1]) / 1e6 / duration * 100)));
    });
    child.on('error', reject);
    child.on('exit', code => { signal?.removeEventListener('abort', abort); code === 0 ? resolve() : reject(new Error(canceled ? 'Exportación cancelada.' : `No se pudo crear el MP4. ${stderr.split(/\r?\n/).filter(Boolean).slice(-2).join(' ')}`)); });
  });
}
function hasAudio(file: string) {
  return new Promise<boolean>((resolve, reject) => {
    const child = spawn(ffmpegPath(), ['-hide_banner', '-i', file], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-40000); });
    child.on('error', reject);
    child.on('exit', () => resolve(/Stream #\d+:\d+(?:\([^)]*\))?: Audio:/.test(stderr)));
  });
}
function scaleFilter(resolution: Settings['captureResolution']) {
  if (resolution === 'native') return '';
  const limits = { '1080p': [1920, 1080], '1440p': [2560, 1440], '2160p': [3840, 2160] } as const;
  const [width, height] = limits[resolution];
  return `scale=w='if(gte(iw,ih),min(iw,${width}),min(iw,${height}))':h='if(gte(iw,ih),min(ih,${height}),min(ih,${width}))':force_original_aspect_ratio=decrease:force_divisible_by=2`;
}
function editFilter(segments: CutRange[], audio: boolean, scale: string, audioFilter: string) {
  const filters: string[] = [];
  for (const [index, segment] of segments.entries()) {
    const range = `start=${segment.start.toFixed(3)}:end=${segment.end.toFixed(3)}`;
    filters.push(`[0:v:0]trim=${range},setpts=PTS-STARTPTS[v${index}]`);
    if (audio) filters.push(`[0:a:0]atrim=${range},asetpts=PTS-STARTPTS[a${index}]`);
  }
  const inputs = segments.map((_, index) => `[v${index}]${audio ? `[a${index}]` : ''}`).join('');
  filters.push(`${inputs}concat=n=${segments.length}:v=1:a=${audio ? 1 : 0}[vconcat]${audio ? '[aconcat]' : ''}`);
  if (audio) filters.push(`[aconcat]${audioFilter || 'anull'}[aout]`);
  filters.push(scale ? `[vconcat]${scale}[vout]` : '[vconcat]null[vout]');
  return filters.join(';');
}
export async function exportMp4(store: RecordingStore, recording: Recording, title: unknown, cutsInput: unknown, durationInput: unknown, resolution: Settings['captureResolution'] = '1080p', progress?: (percent: number) => void, signal?: AbortSignal, formatInput?: unknown,assetsInput?:unknown) {
  const name = validTitle(title);
  if (typeof durationInput !== 'number' || !Number.isFinite(durationInput) || durationInput <= 0 || (recording.duration > 0 && durationInput > recording.duration + .5)) throw new Error('La duración del video no es válida.');
  const cuts = normalizeCuts(cutsInput, durationInput);
  const format = normalizeFormat(formatInput ?? recording.format, durationInput);
  const segments = keptSegments(cuts, durationInput);
  const choice = await dialog.showSaveDialog({
    title: 'Exportar como MP4',
    defaultPath: path.join(store.root, 'recordings', `${safeFilename(name)}.mp4`),
    filters: [{ name: 'Video MP4', extensions: ['mp4'] }]
  });
  if (choice.canceled || !choice.filePath) return null;
  const destination = path.resolve(choice.filePath.endsWith('.mp4') ? choice.filePath : `${choice.filePath}.mp4`);
  const temporary = `${destination}.${Date.now()}.partial.mp4`;
  const previous = `${destination}.${Date.now()}.previous.mp4`;
  let workspace: string | undefined;
  await fs.mkdir(path.dirname(destination), { recursive: true });
  try {
    const input = store.getPath(recording.id);
    const disk = await fs.statfs(path.dirname(destination));
    if (disk.bavail * disk.bsize < Math.max(256 * 1024 * 1024, recording.size * 1.15)) throw new Error('No hay espacio suficiente para exportar el MP4 en esa ubicación.');
    const scale = scaleFilter(resolution);
    const audioFilter = await normalizedAudioFilter(input), audioOptions = audioFilter ? ['-af', audioFilter] : [];
    const outputDuration = segments.reduce((sum, segment) => sum + segment.end - segment.start, 0);
    const compact=['vertical','portrait','square'].includes(format.output);
    const encode = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', compact?'14':'18', '-pix_fmt', 'yuv420p', '-fps_mode', 'passthrough', '-video_track_timescale', '90000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-progress', 'pipe:2', '-nostats', temporary];
    const resize = scale ? ['-vf', scale] : [];
    if (format.output !== 'original') {
      const independent = await store.sources.read(recording.id);
      if (!independent || !recording.hasSources) throw new Error('Esta toma no contiene las fuentes necesarias para cambiar el formato. Elige el original o graba una toma nueva con cámara.');
      const meta = { ...independent, duration: durationInput };
      workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'tomixel-vertical-'));
      const audio = await hasAudio(input), width = presentationExportPlan(format,resolution,meta).width;
      await fs.writeFile(path.join(workspace, 'cursor.cmd'), cropCommands(meta, format, width));
      const legacy=assetsInput===undefined&&format.output==='vertical'&&!format.verticalBackground;
      if(!legacy)await writePresentationAssets(workspace,format,width,assetsInput,meta);
      const captions=captionsEnabled(format)?await store.captions.read(recording.id,durationInput):null;
      const withCaptions=await writeSubtitleAssets(workspace,path.join(__dirname,'../dist/fonts/NotoSans-SemiBold.ttf'),format,width,captions,(assetsInput as {captions?:unknown})?.captions);
      await fs.writeFile(path.join(workspace, 'filters.txt'), legacy?verticalGraph(meta,format,width,segments,audio,audioFilter):presentationGraph(meta,format,width,segments,audio,audioFilter,withCaptions));
      const images=legacy?[]:presentationInputs(workspace,Math.min(60,Math.max(1,meta.fps||30)));
      await run(['-hide_banner','-loglevel','error','-y','-i',input,'-i',store.getSourcePath(recording.id,'screen'),'-i',store.getSourcePath(recording.id,'camera'),...images,'-filter_complex_threads','2','-filter_complex_script',path.join(workspace,'filters.txt'),'-map','[vout]',...(audio?['-map','[aout]']:[]),'-threads','4',...encode],outputDuration,progress,signal,workspace);
    }
    else if (!cuts.length) await run(['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-map', '0:v:0', '-map', '0:a?', ...resize, ...audioOptions, ...encode], outputDuration, progress, signal);
    else if (segments.length === 1) await run(['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-ss', segments[0].start.toFixed(3), '-t', (segments[0].end - segments[0].start).toFixed(3), '-map', '0:v:0', '-map', '0:a?', ...resize, ...audioOptions, ...encode], outputDuration, progress, signal);
    else {
      const audio = await hasAudio(input);
      await run(['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-filter_complex', editFilter(segments, audio, scale, audioFilter), '-map', '[vout]', ...(audio ? ['-map', '[aout]'] : []), ...encode], outputDuration, progress, signal);
    }
    let replaced = false;
    try { await fs.rename(destination, previous); replaced = true; } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    try { await fs.rename(temporary, destination); }
    catch (error) { if (replaced) await fs.rename(previous, destination).catch(() => {}); throw error; }
    if (replaced) await fs.rm(previous, { force: true }).catch(() => {});
    progress?.(100); return destination;
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => {});
    throw error;
  } finally {
    if (workspace) await fs.rm(workspace, { recursive: true, force: true }).catch(() => {});
  }
}
