import fs from 'node:fs/promises';
import path from 'node:path';
import { normalizeSources, type ReframeSources } from '../../shared/reframe';
import { reserveDuration } from './webm';
import { atomicJSON } from './settings';

export type SourceKind = 'screen' | 'camera';
function validPosition(position: number | undefined) { return position===undefined || Number.isSafeInteger(position)&&position>=0&&position<=1024**4; }
function sourceBuffer(data: unknown,position: number | undefined) {
  if(!(data instanceof ArrayBuffer)||data.byteLength>4*1024*1024||!data.byteLength||!validPosition(position))throw new Error('Fragmento o posición de fuente inválido.');
  return Buffer.from(data);
}
export class RecordingSources {
  private handles = new Map<string, { handle: fs.FileHandle; header: { offset: number; scale: number } | null }>();
  private containers = new Map<string,'webm'|'mp4'>();
  constructor(private root: string) {}
  folder(id: string) { if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('Grabación inválida.'); return path.join(this.root, '.sources', id); }
  file(id: string, kind: SourceKind) { if (kind !== 'screen' && kind !== 'camera') throw new Error('Fuente inválida.'); return path.join(this.folder(id), `${kind}.${this.containers.get(id)||'webm'}`); }
  async append(id: string, kind: SourceKind, data: unknown, position?: number) {
    const file = this.file(id, kind), key = `${id}/${kind}`;
    let entry = this.handles.get(key), buffer: Buffer = sourceBuffer(data,position);
    if (!entry) {
      await fs.mkdir(this.folder(id), { recursive: true });
      const patch = position===undefined?reserveDuration(buffer):null;
      entry = { handle: await fs.open(file, 'wx'), header: patch ? { offset: patch.offset, scale: patch.scale } : null };
      if (patch) buffer = patch.buffer;
      this.handles.set(key, entry);
    }
    let written = 0;
    while (written < buffer.length) { const result = await entry.handle.write(buffer, written, buffer.length - written, position===undefined?null:position+written); if (!result.bytesWritten) throw new Error('No se pudo guardar la fuente.'); written += result.bytesWritten; }
  }
  async finish(id: string, input: unknown, duration: number) {
    const meta = normalizeSources(input, duration);
    for (const kind of ['screen', 'camera'] as const) {
      const key = `${id}/${kind}`, entry = this.handles.get(key);
      if (!entry) throw new Error('La grabación no contiene ambas fuentes completas.');
      if (entry.header) { const bytes = Buffer.alloc(8); bytes.writeDoubleBE(Math.max(.001, duration) * 1e9 / entry.header.scale); await entry.handle.write(bytes, 0, 8, entry.header.offset); }
      await entry.handle.sync(); await entry.handle.close(); this.handles.delete(key);
      if (meta.container==='mp4') await fs.rename(path.join(this.folder(id),`${kind}.webm`),path.join(this.folder(id),`${kind}.mp4`));
    }
    this.containers.set(id,meta.container||'webm');
    await atomicJSON(path.join(this.folder(id), 'sources.json'), meta);
    return true;
  }
  async read(id: string): Promise<ReframeSources | null> {
    try {
      const input = JSON.parse(await fs.readFile(path.join(this.folder(id), 'sources.json'), 'utf8'));
      if (!Number.isFinite(input.duration) || input.duration <= 0 || input.duration > 604800) return null;
      const meta = normalizeSources(input, input.duration);
      this.containers.set(id,meta.container||'webm');
      for (const kind of ['screen', 'camera'] as const) if (!(await fs.stat(this.file(id, kind))).size) return null;
      return meta;
    } catch { return null; }
  }
  async bytes(id: string) { const sizes = await Promise.all((['screen','camera'] as const).map(kind => fs.stat(this.file(id, kind)).then(s => s.size, () => 0))); return sizes.reduce((a,b)=>a+b,0); }
  async remove(id: string) {
    for (const [key, value] of this.handles) if (key.startsWith(`${id}/`)) { await value.handle.close().catch(() => {}); this.handles.delete(key); }
    await fs.rm(this.folder(id), { recursive: true, force: true });
    this.containers.delete(id);
  }
  async close() { for (const value of this.handles.values()) await value.handle.close().catch(() => {}); this.handles.clear(); }
}
