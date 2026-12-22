import { useEffect, useRef, useState, type Ref } from 'react';
import { AppWindow, ChevronDown, CircleHelp, FolderClosed, Mic, Monitor, ScanLine, ScrollText, SlidersHorizontal, Video, Volume2 } from 'lucide-react';
import type { Config, Settings, Source } from '../../shared/types';
import type { RecorderSnapshot } from '../services/recorder';
import { CaptureDevicePicker, captureDeviceOptions } from '../components/CaptureDevicePicker';
import { Header, Meter, microphoneReading, Toggle } from '../components/ui';
import { notifyTomixel } from '../utils/notifications';

type DeviceKind = 'camera' | 'mic';

function DeviceSummary({ kind, label, summary, status, trigger, expanded, toggle }: {
  kind: DeviceKind; label: string; summary: string; status?: string; trigger: Ref<HTMLButtonElement>; expanded: boolean; toggle: () => void;
}) {
  return <button ref={trigger} className="recording-device-choice" type="button" aria-label={'Seleccionar ' + label.toLocaleLowerCase('es')} aria-expanded={expanded} aria-controls={expanded ? `${kind}-options` : undefined} onClick={toggle}>
    <span className="device-summary" title={status}>
      <strong>{label}</strong>
      <span className="device-current" title={summary}>{summary}</span>

    </span>
    <ChevronDown size={15} />
  </button>;
}

function automaticDevice(devices: MediaDeviceInfo[], active?: string) {
  return devices.find(device => device.deviceId === active)?.label || devices.find(device => device.deviceId === 'default')?.label || undefined;
}

function deviceSummary(options: Map<string, string>, preferred: string, automatic: string | undefined, available: boolean) {
  if (!available) return 'Sin dispositivo';
  return preferred ? options.get(preferred) ?? 'Dispositivo desconectado' : automatic || 'Automático';
}

export function RecorderPanel({ config, state, source, saving, change, navigate, start }: { config: Config; state: RecorderSnapshot; source: Source | null; saving: boolean; change: (patch: Partial<Settings>) => void; navigate: (page: string) => void; start: () => void }) {
  const s = config.settings;
  const [freeBytes, setFreeBytes] = useState<number | null>(null);
  const [picker, setPicker] = useState<DeviceKind | null>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const body = content.current;
    const shell = body?.closest('.home-shell');
    const header = shell?.querySelector('.titlebar');
    if (!body || !header) return;
    const observer = new ResizeObserver(() => {
      // 20px of transparent window margin and two 1px borders.
      const height = Math.ceil(header.getBoundingClientRect().height + body.getBoundingClientRect().height + 22);
      void window.desktop.fitHome(height).catch(() => {});
    });
    observer.observe(body);
    return () => observer.disconnect();
  }, []);
  const triggers = useRef<Partial<Record<DeviceKind, HTMLButtonElement | null>>>({});

  useEffect(() => {
    let current = true;
    setFreeBytes(null);
    void window.desktop.storageStats().then(value => { if (current) setFreeBytes(value.freeBytes); }).catch(() => { if (current) setFreeBytes(-1); });
    return () => { current = false; };
  }, [config.root]);
  const preparing = saving || !state.ready;
  const lowSpace = freeBytes !== null && freeBytes >= 0 && freeBytes < 512 * 1024 * 1024;
  useEffect(() => { if (lowSpace) notifyTomixel('Libera al menos 512 MB para grabar.'); }, [lowSpace]);
  const ready = !preparing && freeBytes !== null && !lowSpace;
  const micLevel = !preparing && s.micEnabled && state.mic ? state.level : 0;
  const micStatus = !s.micEnabled ? 'Apagado' : preparing ? 'Comprobando…' : !state.mic ? 'No disponible' : microphoneReading(micLevel).status;
  const cameraOptions = captureDeviceOptions(state.cameras, 'Cámara');
  const micOptions = captureDeviceOptions(state.microphones, 'Micrófono');
  const automaticCamera = automaticDevice(state.cameras, s.cameraId ? undefined : state.cameraSettings?.deviceId);
  const automaticMic = automaticDevice(state.microphones, s.micId ? undefined : state.audioSettings?.deviceId);

  function closePicker() {
    if (picker) triggers.current[picker]?.focus();
    setPicker(null);
  }
  function togglePicker(kind: DeviceKind) { setPicker(open => open === kind ? null : kind); }
  function renderPicker(kind: DeviceKind) {
    const camera = kind === 'camera';
    return <CaptureDevicePicker id={`${kind}-options`} open={picker === kind} label={camera ? 'Cámara' : 'Micrófono'}
      options={camera ? cameraOptions : micOptions} automatic={camera ? automaticCamera : automaticMic}
      available={camera ? !!state.cameras.length : !!state.microphones.length} current={camera ? s.cameraId : s.micId}
      saving={saving} select={id => {
        if (camera && id !== s.cameraId) change({ cameraId: id });
        if (!camera && id !== s.micId) change({ micId: id });
        closePicker();
      }} />;
  }

  const SourceIcon = source?.crop ? ScanLine : source?.id.startsWith('window:') ? AppWindow : Monitor;
  return <><Header home /><main className="recorder-panel" onKeyDown={event => { if (event.key === 'Escape' && picker) { event.preventDefault(); closePicker(); } }}>
    <div className="home-content" ref={content}>
    <div className="capture-setup">
    <button className="source-card" data-tour="source" title={source?.name} onClick={() => navigate('sources')}>
      <span className="source-icon"><SourceIcon size={20} /></span>
      <span><small>Qué quieres grabar</small><strong>{source?.name || 'Elegir fuente'}</strong></span>

    </button>
    <div data-tour="devices" className="capture-inputs">
      <div>
        <div className="device-row recording-device-row">
          <Video size={20} />
          <DeviceSummary kind="camera" label="Cámara" summary={deviceSummary(cameraOptions, s.cameraId, automaticCamera, !!state.cameras.length)} trigger={element => { triggers.current.camera = element; }} expanded={picker === 'camera'} toggle={() => togglePicker('camera')} />
          <Toggle label="Activar cámara" checked={s.cameraEnabled} onChange={on => change({ cameraEnabled: on })} disabled={preparing || (!state.cameras.length && !s.cameraEnabled)} />
        </div>
        {renderPicker('camera')}
      </div>
      <div className="device-with-meter">
        <div className="device-row recording-device-row">
          <Mic size={20} />
          <DeviceSummary kind="mic" label="Micrófono" summary={deviceSummary(micOptions, s.micId, automaticMic, !!state.microphones.length)} status={s.micEnabled ? micStatus : undefined} trigger={element => { triggers.current.mic = element; }} expanded={picker === 'mic'} toggle={() => togglePicker('mic')} />
          <Toggle label="Activar micrófono" checked={s.micEnabled} onChange={on => change({ micEnabled: on })} disabled={preparing || (!state.microphones.length && !s.micEnabled)} />
        </div>
        <Meter level={micLevel} statusText={micLevel === 0 ? micStatus : undefined} />
        {renderPicker('mic')}
      </div>
      <div className="device-row system-device-row">
        <Volume2 size={20} /><span className="device-label">Audio del sistema</span>
        <Toggle label="Audio del sistema" checked={s.systemAudio} onChange={on => change({ systemAudio: on })} disabled={saving || !config.systemAudioSupported} />
      </div>
    </div>
    </div>
    <button className="primary record-button" data-tour="record" onClick={start} disabled={!ready}><span className="record-screen-icon" aria-hidden="true"><Monitor size={19} strokeWidth={2.1} /></span>{lowSpace ? 'Espacio insuficiente' : preparing ? 'Preparando dispositivos…' : 'Iniciar grabación'}</button>
    <footer className="panel-footer">
      <button data-tour="settings" onClick={() => navigate('settings')}><SlidersHorizontal size={18} />Ajustes</button>
      <button onClick={() => s.teleprompterText.trim() ? void window.desktop.showTeleprompter().catch(() => navigate('settings-teleprompter')) : navigate('settings-teleprompter')}><ScrollText size={18} />Teleprompter</button>
      <button onClick={() => navigate('help')}><CircleHelp size={18} />Ayuda</button>
      <button onClick={() => navigate('library')}><FolderClosed size={18} />Biblioteca</button>
    </footer>
    </div>
  </main></>;
}
