import { Check, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

export function captureDeviceOptions(devices: MediaDeviceInfo[], label: string) {
  const options = new Map<string, string>();
  for (const { deviceId, label: name } of devices) {
    if (deviceId && deviceId !== 'default' && !options.has(deviceId)) options.set(deviceId, name.trim() || `${label} ${options.size + 1}`);
  }
  return options;
}

export function CaptureDevicePicker({ id, label, options, automatic, available, current, saving, select, open }: {
  id: string; label: string; options: Map<string, string>; automatic?: string; available: boolean; current: string;
  saving: boolean; select: (id: string) => void; open: boolean;
}) {
  const [query, setQuery] = useState('');
  useEffect(() => { if (!open) setQuery(''); }, [open]);
  const normalize = (value: string) => value.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const choices = available || current ? [['', 'Automático'], ...options] : [];
  const filtered = choices.filter(([id, name]) => terms.every(term => normalize(id ? name : `${name} ${automatic ?? ''}`).includes(term)));
  return <div id={id} className="device-disclosure" data-open={open} aria-hidden={!open} inert={!open}>
    <div className="device-clip"><section className="device-picker" aria-label={label}>
      {(choices.length >= 8 || query) && <label className="device-search"><Search size={13} /><input type="search" aria-label="Buscar dispositivo" placeholder="Buscar" value={query} onChange={event => setQuery(event.target.value)} /></label>}
    <div className="device-list" role="group" aria-label={`Dispositivos de ${label.toLocaleLowerCase('es')}`}>
        {!available && <p role="status">No hay dispositivos disponibles.</p>}
        {available && current && !options.has(current) && <p role="status">El dispositivo anterior está desconectado.</p>}
        {choices.length > 0 && filtered.length === 0 && <p role="status">No se encontraron dispositivos.</p>}
        {filtered.map(([id, name]) => <button key={id} type="button" aria-current={current === id ? 'true' : undefined} disabled={saving} onClick={() => select(id)}>
          <span className="device-option-name"><strong title={!id ? automatic : undefined}>{name}</strong></span>
          {current === id && <Check size={17} aria-label="Seleccionado" />}
        </button>)}
    </div>
    </section></div>
  </div>;
}
