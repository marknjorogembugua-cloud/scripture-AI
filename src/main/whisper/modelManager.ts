import { app } from 'electron'
import { mkdir, rename, stat } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { join } from 'node:path'
import type { WhisperModelSize, ModelDownloadProgress } from '@shared/ipcContract'

const MODEL_BASE_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main'

function modelFileName(model: WhisperModelSize): string {
  return `ggml-${model}.bin`
}

function modelsDir(): string {
  return join(app.getPath('userData'), 'models')
}

export function modelPath(model: WhisperModelSize): string {
  return join(modelsDir(), modelFileName(model))
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

// Downloads a ggml whisper model into userData/models on first use, and
// returns its local path. Skips the download if it's already there. Models
// are 75MB-500MB depending on size, so they're never bundled in the installer.
export async function ensureModel(
  model: WhisperModelSize,
  onProgress?: (progress: ModelDownloadProgress) => void
): Promise<string> {
  const dest = modelPath(model)
  if (await fileExists(dest)) {
    onProgress?.({ model, receivedBytes: 1, totalBytes: 1, done: true })
    return dest
  }

  await mkdir(modelsDir(), { recursive: true })
  const tmpDest = `${dest}.download`
  const url = `${MODEL_BASE_URL}/${modelFileName(model)}`

  const response = await fetch(url)
  if (!response.ok || !response.body) {
    throw new Error(`Failed to download model ${model}: HTTP ${response.status}`)
  }

  const totalBytes = Number(response.headers.get('content-length') ?? 0)
  let receivedBytes = 0

  await new Promise<void>((resolve, reject) => {
    const fileStream = createWriteStream(tmpDest)
    const reader = response.body!.getReader()

    fileStream.on('error', reject)
    fileStream.on('finish', resolve)

    function pump(): void {
      reader
        .read()
        .then(({ done, value }) => {
          if (done) {
            fileStream.end()
            return
          }
          receivedBytes += value.length
          onProgress?.({ model, receivedBytes, totalBytes, done: false })
          fileStream.write(value, pump)
        })
        .catch(reject)
    }
    pump()
  })

  await rename(tmpDest, dest)
  onProgress?.({ model, receivedBytes: totalBytes, totalBytes, done: true })
  return dest
}
