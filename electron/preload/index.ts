import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopAPI } from '../../shared/types';
function listen<T>(channel: string, fn: (value: T) => void) {
  const listener = (_: Electron.IpcRendererEvent, value: T) => fn(value);
  ipcRenderer.on(channel, listener); return () => ipcRenderer.removeListener(channel, listener);
}
const api: DesktopAPI = {
  notify: message => ipcRenderer.invoke('notify', message),
  appendVoice:(id,data)=>ipcRenderer.invoke('append-voice',id,data),finishVoice:id=>ipcRenderer.invoke('finish-voice',id),abortVoice:id=>ipcRenderer.invoke('abort-voice',id),
  captions:id=>ipcRenderer.invoke('captions',id),ensureCaptions:id=>ipcRenderer.invoke('captions-ensure',id),retryCaptions:id=>ipcRenderer.invoke('captions-retry',id),cancelCaptions:id=>ipcRenderer.invoke('captions-cancel',id),
  saveCaptions:(id,document)=>ipcRenderer.invoke('captions-save',id,document),onCaptions:fn=>listen('captions-state',fn),
  config: () => ipcRenderer.invoke('config'), setSettings: s => ipcRenderer.invoke('settings', s), chooseFolder: () => ipcRenderer.invoke('choose-folder'),
  validateShortcuts: s => ipcRenderer.invoke('validate-shortcuts', s),
  sources: () => ipcRenderer.invoke('sources'), selectSource: (id, audio) => ipcRenderer.invoke('select-source', id, audio),
  begin: () => ipcRenderer.invoke('begin'), abort: id => ipcRenderer.invoke('abort', id), append: (id, chunk) => ipcRenderer.invoke('append', id, chunk), finish: (id, duration) => ipcRenderer.invoke('finish', id, duration),
  appendSource: (id, kind, chunk, position) => ipcRenderer.invoke('append-source', id, kind, chunk, position), finishSources: (id, meta, duration) => ipcRenderer.invoke('finish-sources', id, meta, duration), abortSources: id => ipcRenderer.invoke('abort-sources', id),
  editorSources: id => ipcRenderer.invoke('editor-sources', id), saveFormat: (id, format) => ipcRenderer.invoke('save-format', id, format),
  save: (id, title) => ipcRenderer.invoke('save', id, title), discard: id => ipcRenderer.invoke('discard', id), discardRestart: id => ipcRenderer.invoke('discard-restart', id),
  leaveRecording: (id, title, choice) => ipcRenderer.invoke('leave-recording', id, title, choice), reviewActive: active => ipcRenderer.invoke('review-active', active), closeReviewed: () => ipcRenderer.invoke('close-reviewed'),
  saveEdits: (id, cuts) => ipcRenderer.invoke('save-edits', id, cuts), saveScreenshot: (id, png) => ipcRenderer.invoke('save-screenshot', id, png), copyScreenshot: png => ipcRenderer.invoke('copy-screenshot', png),
  library: () => ipcRenderer.invoke('library'), rename: (id, title) => ipcRenderer.invoke('rename', id, title), remove: id => ipcRenderer.invoke('remove', id), removeMany: ids => ipcRenderer.invoke('remove-many', ids),
  thumbnail: id => ipcRenderer.invoke('thumbnail', id), editorProxy: id => ipcRenderer.invoke('editor-proxy', id), exportMp4: (id, title, cuts, duration, format, assets) => ipcRenderer.invoke('export-mp4', id, title, cuts, duration, format,assets),
  cancelExport: id => ipcRenderer.invoke('cancel-export', id), revealExport: id => ipcRenderer.invoke('reveal-export', id), clearEditorCache: () => ipcRenderer.invoke('clear-editor-cache'),
  cursor: displayId => ipcRenderer.invoke('cursor', displayId), storageStats: () => ipcRenderer.invoke('storage-stats'),
  openFolder: id => ipcRenderer.invoke('open-folder', id), status: s => ipcRenderer.invoke('status', s), layout: page => ipcRenderer.invoke('layout', page),
  fitHome: height => ipcRenderer.invoke('fit-home', height),
  stageLayout: page => ipcRenderer.invoke('stage-layout', page), revealLayout: () => ipcRenderer.invoke('reveal-layout'),
  close: () => ipcRenderer.invoke('close'), minimize: () => ipcRenderer.invoke('minimize'), bubble: (show, fullscreen) => ipcRenderer.invoke('bubble', show, fullscreen), bubbleConfig: () => ipcRenderer.invoke('bubble-config-current'),
  bubblePosition: () => ipcRenderer.invoke('bubble-position-current'),
  cameraAction: action => ipcRenderer.invoke('camera-action', action), chooseCameraImage: () => ipcRenderer.invoke('camera-image'), chooseCameraBackground: () => ipcRenderer.invoke('camera-background-image'),
  setFullscreenScale: value => ipcRenderer.invoke('camera-scale', value),
  moveBubble: delta => ipcRenderer.invoke('bubble-move', delta),
  cameraVideoReady: () => ipcRenderer.send('camera-video-ready'), cameraVideoPacket: packet => ipcRenderer.send('camera-video-packet', packet),
  showTeleprompter: () => ipcRenderer.invoke('teleprompter-show'), hideTeleprompter: () => ipcRenderer.invoke('teleprompter-hide'),
  dragTeleprompter: action => ipcRenderer.invoke('teleprompter-drag', action),
  onCommand: fn => listen('command', fn), onPosition: fn => listen('bubble-position', fn), onBubbleConfig: fn => listen('bubble-config', fn), onCameraVideoReady: fn => listen('camera-video-ready', fn), onCameraVideoPacket: fn => listen('camera-video-packet', fn), onTeleprompterVisibility: fn => listen('teleprompter-visibility', fn),
  onEditorProgress: fn => listen('editor-progress', fn), onNavigate: fn => listen('navigate', fn),
  exitReady: () => ipcRenderer.invoke('exit-ready')
};
contextBridge.exposeInMainWorld('desktop', Object.freeze(api));
