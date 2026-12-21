import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, FolderOpen, Pencil, Play, Search, Trash2, Video, X } from 'lucide-react';
import type { Recording } from '../../shared/types';
import { Header } from '../components/ui';
import { bytes, duration } from '../utils/format';

function Thumbnail({ recording, open }: { recording: Recording; open: () => void }) {
  const [image, setImage] = useState<string | null>(null);
  useEffect(() => { let active = true; void window.desktop.thumbnail(recording.id).then(value => { if (active) setImage(value); }).catch(() => {}); return () => { active = false; }; }, [recording.id]);
  return <button className="play-tile" aria-label={`Reproducir ${recording.title}`} onClick={open}>{image && <img src={image} alt="" />}<span><Play size={24} /></span></button>;
}

export function Library({ back, open, error, recovered = 0 }: { back: () => void; open: (r: Recording) => void; error: (e: unknown) => void; recovered?: number }) {
  const [items, setItems] = useState<Recording[]>([]), [query, setQuery] = useState(''), [edit, setEdit] = useState(''), [title, setTitle] = useState(''), [sort, setSort] = useState('newest'), [selected, setSelected] = useState<string[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const search = useRef<HTMLInputElement>(null);
  async function refresh() {
    try {
      const value = await window.desktop.library();
      setItems(value);
      setSelected(current => current.filter(id => value.some(item => item.id === id)));
      setPhase('ready');
    } catch { setPhase('error'); }
  }
  useEffect(() => { void refresh(); }, []);
  const visible = useMemo(() => {
    const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es');
    const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
    return items.filter(item => {
      const name = normalize(item.title);
      return terms.every(term => name.includes(term));
    }).sort((a, b) => sort === 'name' ? a.title.localeCompare(b.title) : sort === 'duration' ? b.duration - a.duration : sort === 'size' ? b.size - a.size : b.createdAt.localeCompare(a.createdAt));
  }, [items, query, sort]);
  function clearSearch() { setQuery(''); search.current?.focus(); }
  async function rename(id: string) { try { await window.desktop.rename(id, title); setEdit(''); await refresh(); } catch (e) { error(e); } }
  async function remove(id: string) { try { if (await window.desktop.remove(id)) await refresh(); } catch (e) { error(e); } }
  async function removeSelected() { try { if (await window.desktop.removeMany(selected)) { setSelected([]); await refresh(); } } catch (e) { error(e); } }
  return <><Header title="Biblioteca" back={back} />
    <main className="page-content">
      {recovered > 0 && <div className="recovery-banner" role="status"><strong>{recovered} {recovered === 1 ? 'grabación recuperada' : 'grabaciones recuperadas'}</strong><span>Reproduce cada borrador y decide si deseas guardarlo o descartarlo.</span></div>}
      <div className="page-heading">
        <div><h1>Tus grabaciones</h1>{phase === 'ready' && <p>{items.length} {items.length === 1 ? 'grabación' : 'grabaciones'} en este equipo.</p>}</div>
        <button className="secondary" onClick={() => void window.desktop.openFolder().catch(error)}><FolderOpen size={17} />Abrir carpeta</button>
      </div>
      <div className="library-tools">
        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input ref={search} placeholder="Buscar grabaciones…" aria-label="Buscar grabaciones" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape' && query) { event.preventDefault(); clearSearch(); } }} />
          {query && <button type="button" className="icon-button" aria-label="Limpiar búsqueda" title="Limpiar búsqueda" onClick={clearSearch}><X size={16} /></button>}
        </div>
        <select aria-label="Ordenar grabaciones" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Más recientes</option><option value="name">Nombre</option><option value="duration">Mayor duración</option><option value="size">Mayor tamaño</option></select>
        {phase === 'ready' && selected.length > 0 && <button className="secondary danger" onClick={() => void removeSelected()}><Trash2 size={16} />Eliminar {selected.length}</button>}
      </div>
      {phase === 'loading' && <p className="library-status" role="status">Cargando grabaciones…</p>}
      {phase === 'error' && <div className="empty-state" role="alert"><h2>No se pudo cargar la biblioteca</h2><button className="secondary" onClick={() => { setPhase('loading'); void refresh(); }}>Reintentar</button></div>}
      {phase === 'ready' && <>
        {items.length > 0 && query.trim() && visible.length > 0 && <p className="library-status" role="status">{visible.length} {visible.length === 1 ? 'resultado' : 'resultados'}</p>}
        <div className="recordings-list">
          {visible.map(r => <article className={`recording-item ${r.recovered ? 'is-recovered' : ''}`} key={r.id}>
            <label className="recording-select"><input type="checkbox" aria-label={`Seleccionar ${r.title}`} checked={selected.includes(r.id)} onChange={e => setSelected(current => e.target.checked ? [...current, r.id] : current.filter(id => id !== r.id))} /></label>
            <Thumbnail recording={r} open={() => open(r)} />
            <div className="recording-info">
              {edit === r.id ? <form onSubmit={e => { e.preventDefault(); void rename(r.id); }}><input aria-label="Nuevo título" value={title} onChange={e => setTitle(e.target.value)} maxLength={160} autoFocus /><button className="icon-button" aria-label="Guardar título"><Check size={16} /></button><button type="button" className="icon-button" aria-label="Cancelar cambio" onClick={() => setEdit('')}><X size={16} /></button></form> : <button className="recording-title" onClick={() => open(r)}>{r.title}</button>}
              <small>{new Date(r.createdAt).toLocaleDateString()} · {duration(r.duration)} · {bytes(r.size)}{r.recovered && <span className="recovered-badge">Recuperada</span>}<span className="draft-badge">{r.saved ? 'Borrador' : 'Sin guardar'}</span></small>
            </div>
            <div className="item-actions"><button className="icon-button" title="Renombrar" aria-label={`Renombrar ${r.title}`} onClick={() => { setEdit(r.id); setTitle(r.title); }}><Pencil size={17} /></button><button className="icon-button" title="Abrir ubicación" aria-label={`Abrir ubicación de ${r.title}`} onClick={() => void window.desktop.openFolder(r.id).catch(error)}><FolderOpen size={17} /></button><button className="icon-button danger" title="Eliminar" aria-label={`Eliminar ${r.title}`} onClick={() => void remove(r.id)}><Trash2 size={17} /></button></div>
          </article>)}
        </div>
        {!items.length ? <div className="empty-state"><span><Video size={32} /></span><h2>Tu primera grabación empieza aquí</h2><p>Graba una idea, una explicación o algo que quieras recordar.</p><button className="primary" onClick={back}>Crear una grabación</button></div>
          : !visible.length && <div className="empty-state" role="status"><span><Search size={28} /></span><h2>Sin resultados</h2><p>Prueba con otro nombre de grabación.</p></div>}
      </>}
    </main>
  </>;
}
