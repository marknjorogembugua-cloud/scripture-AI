import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  DisplayInfo,
  ModelDownloadProgress,
  TranscriptSegment,
  VerseCandidate,
  VerseText,
  WhisperModelSize
} from '@shared/ipcContract'
import { TranscriptPane } from './components/TranscriptPane'
import { CandidateQueue, type ResolvedCandidate } from './components/CandidateQueue'
import { VerseSearch } from './components/VerseSearch'
import { SettingsPanel, type ModelStatus } from './components/SettingsPanel'
import { startCapture, listAudioInputDevices, type CaptureHandle } from './audio/capture'
import { api } from './api'

const MAX_TRANSCRIPT_LINES = 200

// Explicit references score 0.85-0.95; quote matches are capped at 0.8 (see
// quoteIndex.ts) and only reach that ceiling on a near-exact match. So this
// threshold effectively means: auto-display fires for stated references and
// for quotes matched almost word-for-word, but a fuzzier quote match still
// waits for an operator to confirm it, even with auto-display turned on.
const AUTO_DISPLAY_MIN_CONFIDENCE = 0.8

export function App() {
  const [segments, setSegments] = useState<TranscriptSegment[]>([])
  const [candidates, setCandidates] = useState<ResolvedCandidate[]>([])

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState('')

  const [modelSize, setModelSize] = useState<WhisperModelSize>('base.en')
  const [modelStatus, setModelStatus] = useState<ModelStatus>('idle')
  const [modelProgress, setModelProgress] = useState<ModelDownloadProgress | null>(null)

  const [displays, setDisplays] = useState<DisplayInfo[]>([])
  const [selectedDisplayId, setSelectedDisplayId] = useState<number | null>(null)

  const [autoDisplay, setAutoDisplay] = useState(true)
  const [listening, setListeningState] = useState(false)
  const [captureError, setCaptureError] = useState<string | null>(null)

  const captureRef = useRef<CaptureHandle | null>(null)

  const refreshDevices = useCallback(() => {
    listAudioInputDevices().then(setDevices).catch(console.error)
  }, [])

  const refreshDisplays = useCallback(() => {
    api.listDisplays().then((list) => {
      setDisplays(list)
      if (selectedDisplayId === null) {
        const external = list.find((d) => !d.isPrimary) ?? list[0]
        if (external) setSelectedDisplayId(external.id)
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    refreshDisplays()
  }, [refreshDisplays])

  useEffect(() => {
    const offSegment = api.onTranscriptSegment((segment) => {
      setSegments((prev) => [...prev, segment].slice(-MAX_TRANSCRIPT_LINES))
    })
    const offProgress = api.onModelDownloadProgress((progress) => {
      setModelProgress(progress)
      if (progress.done) setModelStatus('ready')
    })
    return () => {
      offSegment()
      offProgress()
    }
  }, [])

  const pushToDisplay = useCallback((verse: VerseText) => {
    api.pushVerseToDisplay(verse)
  }, [])

  useEffect(() => {
    const offCandidate = api.onVerseCandidate((candidate: VerseCandidate) => {
      setCandidates((prev) => [...prev, { ...candidate, verse: null }])
      api.searchVerse(candidate).then((verse) => {
        setCandidates((prev) => prev.map((c) => (c.id === candidate.id ? { ...c, verse } : c)))
        if (autoDisplay && verse && candidate.confidence >= AUTO_DISPLAY_MIN_CONFIDENCE) {
          pushToDisplay(verse)
          setCandidates((prev) => prev.filter((c) => c.id !== candidate.id))
        }
      })
    })
    return offCandidate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDisplay, pushToDisplay])

  async function handleLoadModel(): Promise<void> {
    setModelStatus('loading')
    setModelProgress(null)
    try {
      await api.ensureModel(modelSize)
      setModelStatus('ready')
    } catch (err) {
      console.error(err)
      setModelStatus('error')
    }
  }

  async function handleToggleListening(): Promise<void> {
    if (listening) {
      captureRef.current?.stop()
      captureRef.current = null
      await api.setListening(false)
      setListeningState(false)
      return
    }

    setCaptureError(null)
    try {
      await api.setListening(true)
      captureRef.current = await startCapture(selectedDeviceId || undefined, (samples, sampleRate) => {
        api.sendAudioChunk(samples, sampleRate).catch(console.error)
      })
      setListeningState(true)
    } catch (err) {
      console.error(err)
      await api.setListening(false)
      setCaptureError(err instanceof Error ? err.message : String(err))
    }
  }

  function handleConfirmCandidate(candidate: ResolvedCandidate): void {
    if (!candidate.verse) return
    pushToDisplay(candidate.verse)
    setCandidates((prev) => prev.filter((c) => c.id !== candidate.id))
  }

  function handleDismissCandidate(candidateId: string): void {
    setCandidates((prev) => prev.filter((c) => c.id !== candidateId))
  }

  async function handleSelectDisplay(id: number): Promise<void> {
    setSelectedDisplayId(id)
    await api.setDisplayTarget(id)
  }

  return (
    <div className="app-shell">
      <header>
        <h1>Scripture AI</h1>
        <p className="subtitle">Live scripture detection for church services</p>
      </header>
      <div className="app-grid">
        <div className="app-column">
          <TranscriptPane segments={segments} />
          <VerseSearch onPush={pushToDisplay} />
        </div>
        <div className="app-column">
          <CandidateQueue
            candidates={candidates}
            onConfirm={handleConfirmCandidate}
            onDismiss={handleDismissCandidate}
          />
        </div>
        <div className="app-column">
          <SettingsPanel
            devices={devices}
            onRefreshDevices={refreshDevices}
            selectedDeviceId={selectedDeviceId}
            onSelectDevice={setSelectedDeviceId}
            modelSize={modelSize}
            onSelectModelSize={setModelSize}
            modelStatus={modelStatus}
            modelProgress={modelProgress}
            onLoadModel={handleLoadModel}
            displays={displays}
            onRefreshDisplays={refreshDisplays}
            selectedDisplayId={selectedDisplayId}
            onSelectDisplay={handleSelectDisplay}
            autoDisplay={autoDisplay}
            onToggleAutoDisplay={setAutoDisplay}
            listening={listening}
            onToggleListening={handleToggleListening}
            captureError={captureError}
          />
        </div>
      </div>
    </div>
  )
}
