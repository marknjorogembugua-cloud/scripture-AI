import type { DisplayInfo, ModelDownloadProgress, WhisperModelSize } from '@shared/ipcContract'
import { ThemePicker } from './ThemePicker'

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error'

export function SettingsPanel({
  churchName,
  onChangeChurchName,
  onCommitChurchName,
  devices,
  onRefreshDevices,
  selectedDeviceId,
  onSelectDevice,
  modelSize,
  onSelectModelSize,
  modelStatus,
  modelProgress,
  onLoadModel,
  displays,
  onRefreshDisplays,
  selectedDisplayId,
  onSelectDisplay,
  autoDisplay,
  onToggleAutoDisplay,
  themeId,
  customBackgroundImage,
  onSelectTheme,
  onSelectCustomImage,
  listening,
  onToggleListening,
  captureError
}: {
  churchName: string
  onChangeChurchName: (name: string) => void
  onCommitChurchName: (name: string) => void
  devices: MediaDeviceInfo[]
  onRefreshDevices: () => void
  selectedDeviceId: string
  onSelectDevice: (id: string) => void
  modelSize: WhisperModelSize
  onSelectModelSize: (size: WhisperModelSize) => void
  modelStatus: ModelStatus
  modelProgress: ModelDownloadProgress | null
  onLoadModel: () => void
  displays: DisplayInfo[]
  onRefreshDisplays: () => void
  selectedDisplayId: number | null
  onSelectDisplay: (id: number) => void
  autoDisplay: boolean
  onToggleAutoDisplay: (value: boolean) => void
  themeId: string
  customBackgroundImage: string | null
  onSelectTheme: (id: string) => void
  onSelectCustomImage: (dataUrl: string) => void
  listening: boolean
  onToggleListening: () => void
  captureError: string | null
}) {
  const progressPct =
    modelProgress && modelProgress.totalBytes > 0
      ? Math.round((modelProgress.receivedBytes / modelProgress.totalBytes) * 100)
      : null

  return (
    <div className="panel settings-panel">
      <h2>Settings</h2>

      <section className="settings-section">
        <h3>Church</h3>
        <label>
          Church name
          <input
            type="text"
            placeholder="e.g. Grace Community Church"
            value={churchName}
            onChange={(e) => onChangeChurchName(e.target.value)}
            onBlur={(e) => onCommitChurchName(e.target.value)}
          />
        </label>
      </section>

      <section className="settings-section">
        <h3>Audio</h3>
        <label>
          Microphone
          <div className="row">
            <select value={selectedDeviceId} onChange={(e) => onSelectDevice(e.target.value)}>
              <option value="">System default</option>
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || d.deviceId}
                </option>
              ))}
            </select>
            <button onClick={onRefreshDevices}>Refresh</button>
          </div>
        </label>

        <button
          className={listening ? 'danger' : 'primary'}
          disabled={modelStatus !== 'ready'}
          onClick={onToggleListening}
        >
          {listening ? 'Stop Listening' : 'Start Listening'}
        </button>
        {captureError && <p className="error-hint">Couldn't start listening: {captureError}</p>}
      </section>

      <section className="settings-section">
        <h3>Model</h3>
        <label>
          Whisper model
          <div className="row">
            <select
              value={modelSize}
              disabled={listening}
              onChange={(e) => onSelectModelSize(e.target.value as WhisperModelSize)}
            >
              <option value="tiny.en">tiny.en (fastest)</option>
              <option value="base.en">base.en (recommended)</option>
              <option value="small.en">small.en (most accurate)</option>
            </select>
            <button onClick={onLoadModel} disabled={modelStatus === 'loading' || listening}>
              {modelStatus === 'ready' ? 'Reload' : 'Load'}
            </button>
          </div>
          {modelStatus === 'loading' && (
            <p className="hint">Downloading model{progressPct !== null ? ` — ${progressPct}%` : '…'}</p>
          )}
          {modelStatus === 'ready' && <p className="hint success">Model ready</p>}
          {modelStatus === 'error' && <p className="hint error-hint">Model failed to load</p>}
        </label>
      </section>

      <section className="settings-section">
        <h3>Projector Display</h3>
        <label>
          Output display
          <div className="row">
            <select
              value={selectedDisplayId ?? ''}
              onChange={(e) => onSelectDisplay(Number(e.target.value))}
            >
              {displays.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
            <button onClick={onRefreshDisplays}>Refresh</button>
          </div>
        </label>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={autoDisplay}
            onChange={(e) => onToggleAutoDisplay(e.target.checked)}
          />
          Auto-display detected verses (skip confirmation)
        </label>
      </section>

      <section className="settings-section">
        <h3>Display Theme</h3>
        <ThemePicker
          themeId={themeId}
          customBackgroundImage={customBackgroundImage}
          onSelectPreset={onSelectTheme}
          onSelectCustomImage={onSelectCustomImage}
        />
      </section>
    </div>
  )
}
