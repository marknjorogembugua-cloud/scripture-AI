import { contextBridge, ipcRenderer } from 'electron'
import { IPC_INVOKE, IPC_EVENT } from '@shared/ipcContract'
import type {
  AppSettings,
  DisplayInfo,
  ModelDownloadProgress,
  TranscriptSegment,
  VerseCandidate,
  VerseRef,
  VerseText,
  WhisperModelSize
} from '@shared/ipcContract'

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T): void => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const controlApi = {
  ensureModel: (model: WhisperModelSize): Promise<string> =>
    ipcRenderer.invoke(IPC_INVOKE.ensureModel, model),

  setListening: (value: boolean): Promise<void> =>
    ipcRenderer.invoke(IPC_INVOKE.setListening, value),

  sendAudioChunk: (samples: Float32Array, sampleRate: number): Promise<void> =>
    ipcRenderer.invoke(IPC_INVOKE.audioChunk, samples, sampleRate),

  searchVerse: (ref: VerseRef): Promise<VerseText | null> =>
    ipcRenderer.invoke(IPC_INVOKE.searchVerse, ref),

  listDisplays: (): Promise<DisplayInfo[]> => ipcRenderer.invoke(IPC_INVOKE.listDisplays),

  setDisplayTarget: (displayId: number): Promise<void> =>
    ipcRenderer.invoke(IPC_INVOKE.setDisplayTarget, displayId),

  pushVerseToDisplay: (verse: VerseText): Promise<void> =>
    ipcRenderer.invoke(IPC_INVOKE.pushVerseToDisplay, verse),

  clearDisplay: (): Promise<void> => ipcRenderer.invoke(IPC_INVOKE.clearDisplay),

  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke(IPC_INVOKE.getSettings),

  updateSettings: (patch: Partial<AppSettings>): Promise<AppSettings> =>
    ipcRenderer.invoke(IPC_INVOKE.updateSettings, patch),

  onTranscriptSegment: (callback: (segment: TranscriptSegment) => void): (() => void) =>
    subscribe(IPC_EVENT.transcriptSegment, callback),

  onVerseCandidate: (callback: (candidate: VerseCandidate) => void): (() => void) =>
    subscribe(IPC_EVENT.verseCandidate, callback),

  onModelDownloadProgress: (callback: (progress: ModelDownloadProgress) => void): (() => void) =>
    subscribe(IPC_EVENT.modelDownloadProgress, callback)
}

contextBridge.exposeInMainWorld('scriptureAI', controlApi)

export type ControlApi = typeof controlApi
