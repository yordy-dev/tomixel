import { spawn } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';

const PLAYBACK_PEAK_DB = -4.5;

/** Reserve headroom for peak overshoot from AAC encoding. */
export function playbackGainDb(peakDb: number) {
  if (!Number.isFinite(peakDb) || peakDb < -60) return 0;
  return Math.max(0, Math.min(12, Math.round((PLAYBACK_PEAK_DB - peakDb) * 10) / 10));
}

/** Repair legacy voice tracks with one effectively empty stereo channel. */
export function centeredChannelFilter(peaks: number[]) {
  if (peaks.length !== 2) return '';
  const active = peaks.findIndex(peak => Number.isFinite(peak) && peak > -60);
  if (active < 0 || !(peaks[1 - active] < -90)) return '';
  return `pan=stereo|c0=c${active}|c1=c${active}`;
}

function channelPeaks(log: string) {
  return [...log.matchAll(/Channel:\s*\d+([\s\S]*?)(?=Channel:|Overall|$)/g)].map(match => {
    const value = /Peak level dB:\s*(-?[\d.]+|-inf)/.exec(match[1])?.[1];
    return value === '-inf' ? -Infinity : Number(value);
  });
}

export function normalizedAudioFilter(source: string): Promise<string> {
  if (!ffmpegStatic) return Promise.resolve('');
  return new Promise(resolve => {
    const child = spawn(ffmpegStatic!.replace('app.asar', 'app.asar.unpacked'), ['-hide_banner', '-i', source, '-map', '0:a:0', '-vn', '-sn', '-dn', '-af', 'astats=reset=0,volumedetect', '-f', 'null', '-'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let log = '';
    child.stderr.on('data', data => { log = (log + data.toString()).slice(-16000); });
    child.on('error', () => resolve(''));
    child.on('close', code => {
      if (code !== 0) { resolve(''); return; }
      const match = /max_volume:\s*(-?\d+(?:\.\d+)?) dB/.exec(log);
      const gain = playbackGainDb(match ? Number(match[1]) : NaN);
      const ceiling = (10 ** (PLAYBACK_PEAK_DB / 20)).toFixed(6);
      resolve([centeredChannelFilter(channelPeaks(log)), gain ? `volume=${gain.toFixed(1)}dB,alimiter=limit=${ceiling}:level=0:latency=1` : ''].filter(Boolean).join(','));
    });
  });
}
