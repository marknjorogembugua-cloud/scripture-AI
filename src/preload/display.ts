import { contextBridge, ipcRenderer } from 'electron'
import { IPC_EVENT } from '@shared/ipcContract'
import type { VerseText } from '@shared/ipcContract'

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T): void => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const displayApi = {
  onVersePushed: (callback: (verse: VerseText) => void): (() => void) =>
    subscribe(IPC_EVENT.versePushed, callback),

  onDisplayCleared: (callback: () => void): (() => void) =>
    subscribe(IPC_EVENT.displayCleared, callback)
}

contextBridge.exposeInMainWorld('scriptureAI', displayApi)

export type DisplayApi = typeof displayApi
