import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { writeFile, unlink } from 'node:fs/promises'
import { encodeWav } from '@shared/audio/wav'

const require = createRequire(import.meta.url)

// On Linux, LD_LIBRARY_PATH must already be set correctly in the process's
// environment before this module loads — see main/index.ts, which relaunches
// the app with it set if needed. Setting process.env.LD_LIBRARY_PATH from
// inside an already-running process does NOT affect dlopen() resolution for
// native addons (confirmed the hard way: it silently has no effect).
const { transcribe } = require('whisper-node-addon') as {
  transcribe(options: {
    model: string
    fname_inp: string
    language?: string
    translate?: boolean
    no_prints?: boolean
    use_gpu?: boolean
  }): Promise<[string, string, string][]>
}

export class WhisperEngine {
  constructor(private readonly modelFilePath: string) {}

  // Transcribes one buffered chunk of mono PCM audio. Chunk boundaries
  // should fall on natural pauses (see renderer audio/capture.ts) since
  // there's no cross-chunk context window with this file-based API.
  async transcribeChunk(samples: Float32Array, sampleRate: number): Promise<string> {
    const wav = encodeWav(samples, sampleRate)
    const tmpFile = join(tmpdir(), `scripture-ai-${randomUUID()}.wav`)
    await writeFile(tmpFile, wav)

    try {
      const segments = await transcribe({
        model: this.modelFilePath,
        fname_inp: tmpFile,
        language: 'en',
        translate: false,
        no_prints: true,
        use_gpu: false
      })
      return segments
        .map(([, , text]) => text.trim())
        .filter(Boolean)
        .join(' ')
    } finally {
      await unlink(tmpFile).catch(() => {})
    }
  }
}
