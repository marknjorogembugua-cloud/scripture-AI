import { useRef, useState } from 'react'
import { CUSTOM_THEME_ID, THEME_PRESETS } from '@shared/theme/presets'

const MAX_IMAGE_BYTES = 6 * 1024 * 1024

export function ThemePicker({
  themeId,
  customBackgroundImage,
  onSelectPreset,
  onSelectCustomImage
}: {
  themeId: string
  customBackgroundImage: string | null
  onSelectPreset: (id: string) => void
  // Fired with the image as a data URL; selecting an image also means "use it now",
  // so the caller should switch themeId to CUSTOM_THEME_ID at the same time.
  onSelectCustomImage: (dataUrl: string) => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  function openFilePicker(): void {
    fileInputRef.current?.click()
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError(null)
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('That image is too large (max 6MB).')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') onSelectCustomImage(reader.result)
    }
    reader.onerror = () => setError("Couldn't read that image.")
    reader.readAsDataURL(file)
  }

  return (
    <div className="theme-picker">
      <div className="theme-swatches">
        {THEME_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`theme-swatch ${themeId === preset.id ? 'selected' : ''}`}
            style={{ background: preset.background }}
            onClick={() => onSelectPreset(preset.id)}
          >
            <span className="theme-swatch-label">{preset.name}</span>
          </button>
        ))}

        <button
          type="button"
          className={`theme-swatch custom-swatch ${themeId === CUSTOM_THEME_ID ? 'selected' : ''}`}
          style={
            customBackgroundImage
              ? {
                  backgroundImage: `url(${customBackgroundImage})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }
              : undefined
          }
          onClick={() => (customBackgroundImage ? onSelectPreset(CUSTOM_THEME_ID) : openFilePicker())}
        >
          <span className="theme-swatch-label">{customBackgroundImage ? 'Custom image' : 'Upload image…'}</span>
        </button>
      </div>

      {customBackgroundImage && (
        <button type="button" className="link-button" onClick={openFilePicker}>
          Change custom image
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="visually-hidden"
        aria-label="Upload background image"
      />

      {error && <p className="error-hint">{error}</p>}
    </div>
  )
}
