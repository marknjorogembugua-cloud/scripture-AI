import { ipcMain, screen, type BrowserWindow } from 'electron'
import { randomUUID } from 'node:crypto'
import { IPC_INVOKE, IPC_EVENT } from '@shared/ipcContract'
import type {
  AppSettings,
  DisplayInfo,
  TranscriptSegment,
  VerseCandidate,
  VerseRef,
  VerseText,
  WhisperModelSize
} from '@shared/ipcContract'
import { findScriptureReferences } from '@shared/scripture/referenceParser'
import { findQuotedVerses, prewarmQuoteIndex } from '@shared/scripture/quoteIndex'
import { lookupVerse } from '@shared/bible/lookup'
import { ensureModel } from './whisper/modelManager'
import { WhisperEngine } from './whisper/engine'
import { loadSettings, saveSettings } from './settingsStore'

function verseKey(ref: VerseRef): string {
  return `${ref.book} ${ref.chapter}:${ref.verseStart}`
}

interface Deps {
  getControlWindow: () => BrowserWindow | null
  getDisplayWindow: () => BrowserWindow | null
  setDisplayWindowTarget: (displayId: number) => void
}

export function registerIpcHandlers(deps: Deps): void {
  let engine: WhisperEngine | null = null
  let listening = false

  // Building the quote-match index (~1-2s, whole-Bible shingling) is real
  // work — defer it a tick so it doesn't delay the windows appearing, and
  // kick it off now rather than waiting for the first transcript segment.
  setImmediate(prewarmQuoteIndex)

  // Loaded lazily (not awaited up front) so window creation isn't blocked
  // on disk I/O; every access goes through getOrLoadSettings, which caches
  // after the first read.
  let settingsCache: AppSettings | null = null
  let settingsLoadPromise: Promise<AppSettings> | null = null

  async function getOrLoadSettings(): Promise<AppSettings> {
    if (settingsCache) return settingsCache
    if (!settingsLoadPromise) settingsLoadPromise = loadSettings()
    settingsCache = await settingsLoadPromise
    return settingsCache
  }

  function applyWindowTitles(settings: AppSettings): void {
    const suffix = settings.churchName ? `${settings.churchName} — ` : ''
    deps.getControlWindow()?.setTitle(`${suffix}Scripture AI — Control`)
    deps.getDisplayWindow()?.setTitle(`${suffix}Scripture AI — Display`)
  }

  ipcMain.handle(IPC_INVOKE.getSettings, async (): Promise<AppSettings> => {
    const settings = await getOrLoadSettings()
    applyWindowTitles(settings)
    return settings
  })

  ipcMain.handle(
    IPC_INVOKE.updateSettings,
    async (_event, patch: Partial<AppSettings>): Promise<AppSettings> => {
      const current = await getOrLoadSettings()
      const next: AppSettings = { ...current, ...patch }
      settingsCache = next
      await saveSettings(next)
      applyWindowTitles(next)
      deps.getControlWindow()?.webContents.send(IPC_EVENT.settingsChanged, next)
      deps.getDisplayWindow()?.webContents.send(IPC_EVENT.settingsChanged, next)
      return next
    }
  )

  ipcMain.handle(IPC_INVOKE.ensureModel, async (_event, model: WhisperModelSize) => {
    const path = await ensureModel(model, (progress) => {
      deps.getControlWindow()?.webContents.send(IPC_EVENT.modelDownloadProgress, progress)
    })
    engine = new WhisperEngine(path)
    return path
  })

  ipcMain.handle(IPC_INVOKE.setListening, (_event, value: boolean) => {
    listening = value
  })

  ipcMain.handle(
    IPC_INVOKE.audioChunk,
    async (_event, samples: Float32Array, sampleRate: number) => {
      if (!listening || !engine) return

      const text = await engine.transcribeChunk(samples, sampleRate)
      if (!text) return

      const segment: TranscriptSegment = { id: randomUUID(), text, timestamp: Date.now() }
      deps.getControlWindow()?.webContents.send(IPC_EVENT.transcriptSegment, segment)

      const explicitRefs = findScriptureReferences(text)
      const explicitKeys = new Set(explicitRefs.map(verseKey))

      for (const ref of explicitRefs) {
        const candidate: VerseCandidate = {
          id: randomUUID(),
          timestamp: Date.now(),
          matchType: 'reference',
          ...ref
        }
        deps.getControlWindow()?.webContents.send(IPC_EVENT.verseCandidate, candidate)
      }

      // Only look for quoted-but-unreferenced verses when nothing explicit
      // already covered them, so the same verse doesn't show up twice.
      for (const match of findQuotedVerses(text)) {
        if (explicitKeys.has(verseKey(match))) continue
        const candidate: VerseCandidate = {
          id: randomUUID(),
          timestamp: Date.now(),
          matchType: 'quote',
          ...match
        }
        deps.getControlWindow()?.webContents.send(IPC_EVENT.verseCandidate, candidate)
      }
    }
  )

  ipcMain.handle(IPC_INVOKE.searchVerse, (_event, ref: VerseRef) => lookupVerse(ref))

  ipcMain.handle(IPC_INVOKE.listDisplays, (): DisplayInfo[] => {
    const primaryId = screen.getPrimaryDisplay().id
    return screen.getAllDisplays().map((d, i) => ({
      id: d.id,
      label: `Display ${i + 1}${d.id === primaryId ? ' (primary)' : ''} — ${d.bounds.width}x${d.bounds.height}`,
      bounds: d.bounds,
      isPrimary: d.id === primaryId
    }))
  })

  ipcMain.handle(IPC_INVOKE.setDisplayTarget, (_event, displayId: number) => {
    deps.setDisplayWindowTarget(displayId)
  })

  ipcMain.handle(IPC_INVOKE.pushVerseToDisplay, (_event, verse: VerseText) => {
    deps.getDisplayWindow()?.webContents.send(IPC_EVENT.versePushed, verse)
  })

  ipcMain.handle(IPC_INVOKE.clearDisplay, () => {
    deps.getDisplayWindow()?.webContents.send(IPC_EVENT.displayCleared)
  })
}
