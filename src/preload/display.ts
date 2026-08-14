import { contextBridge, ipcRenderer } from 'electron'
import { IPC_INVOKE, IPC_EVENT } from '@shared/ipcContract'
import type { AppSettings, VerseText } from '@shared/ipcContract'

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T): void => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const displayApi = {
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke(IPC_INVOKE.getSettings),

  onVersePushed: (callback: (verse: VerseText) => void): (() => void) =>
    subscribe(IPC_EVENT.versePushed, callback),

  onDisplayCleared: (callback: () => void): (() => void) =>
    subscribe(IPC_EVENT.displayCleared, callback),

  onSettingsChanged: (callback: (settings: AppSettings) => void): (() => void) =>
    subscribe(IPC_EVENT.settingsChanged, callback)
}

contextBridge.exposeInMainWorld('scriptureAI', displayApi)

export type DisplayApi = typeof displayApi
