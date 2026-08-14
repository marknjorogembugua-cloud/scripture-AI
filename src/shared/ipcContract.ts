// Typed IPC contract shared between main process and both renderer windows.

export interface VerseRef {
  book: string
  chapter: number
  verseStart: number
  verseEnd?: number
}

export interface VerseCandidate extends VerseRef {
  id: string
  confidence: number
  matchedText: string
  timestamp: number
  // "reference" = pastor stated it ("John 3:16"); "quote" = the verse was
  // recognized from its wording alone, no reference spoken. Quote matches
  // are inherently fuzzier — see shared/scripture/quoteIndex.ts.
  matchType: 'reference' | 'quote'
}

export interface VerseText extends VerseRef {
  reference: string // human-readable, e.g. "John 3:16"
  text: string
  translation: string
}

export interface TranscriptSegment {
  id: string
  text: string
  timestamp: number
}

export type WhisperModelSize = 'tiny.en' | 'base.en' | 'small.en'

export interface ModelDownloadProgress {
  model: WhisperModelSize
  receivedBytes: number
  totalBytes: number
  done: boolean
}

export interface DisplayInfo {
  id: number
  label: string
  bounds: { x: number; y: number; width: number; height: number }
  isPrimary: boolean
}

// Persisted operator preferences — survive app restarts (see main/settingsStore.ts).
export interface AppSettings {
  churchName: string
  whisperModel: WhisperModelSize
  autoDisplay: boolean
  displayId: number | null
  selectedDeviceId: string
  // Preset id from shared/theme/presets.ts, or 'custom' to use customBackgroundImage.
  themeId: string
  // Data URL of an operator-uploaded background image, only used when themeId === 'custom'.
  customBackgroundImage: string | null
}

// Request/response channels: ipcRenderer.invoke <-> ipcMain.handle
export const IPC_INVOKE = {
  ensureModel: 'scripture-ai:ensure-model', // (model: WhisperModelSize) -> string (local file path)
  audioChunk: 'scripture-ai:audio-chunk', // (Float32Array samples, sampleRate) -> void, triggers async transcription
  searchVerse: 'scripture-ai:search-verse', // (VerseRef) -> VerseText | null
  listDisplays: 'scripture-ai:list-displays', // () -> DisplayInfo[]
  setDisplayTarget: 'scripture-ai:set-display-target', // (displayId: number) -> void
  pushVerseToDisplay: 'scripture-ai:push-verse', // (VerseText) -> void
  clearDisplay: 'scripture-ai:clear-display', // () -> void
  setListening: 'scripture-ai:set-listening', // (boolean) -> void, gates whether audio chunks are transcribed
  getSettings: 'scripture-ai:get-settings', // () -> AppSettings
  updateSettings: 'scripture-ai:update-settings' // (Partial<AppSettings>) -> AppSettings, merges + persists
} as const

// Fire-and-forget: main -> renderer, via webContents.send / ipcRenderer.on
export const IPC_EVENT = {
  // -> control window
  transcriptSegment: 'scripture-ai:transcript-segment', // TranscriptSegment
  verseCandidate: 'scripture-ai:verse-candidate', // VerseCandidate
  modelDownloadProgress: 'scripture-ai:model-download-progress', // ModelDownloadProgress

  // -> display window
  versePushed: 'scripture-ai:verse-pushed', // VerseText
  displayCleared: 'scripture-ai:display-cleared', // void

  // -> both windows
  settingsChanged: 'scripture-ai:settings-changed' // AppSettings
} as const
