// Captures mic audio, forwards raw frames from an AudioWorklet, and buffers
// them into chunks on natural pauses (simple RMS-energy VAD) before handing
// each chunk to onChunk for transcription. There's no cross-chunk context
// window in the whisper-node-addon file-based API, so chunking on silence
// (rather than a fixed timer) keeps most chunks from cutting mid-word.

const SAMPLE_RATE = 16000
const ENERGY_THRESHOLD = 0.012
const SILENCE_HANGOVER_SECONDS = 0.6
const MIN_CHUNK_SECONDS = 1
const MAX_CHUNK_SECONDS = 8

const WORKLET_SOURCE = `
class ForwarderProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0]?.[0]
    if (channel) this.port.postMessage(channel.slice())
    return true
  }
}
registerProcessor('forwarder', ForwarderProcessor)
`

export interface CaptureHandle {
  stop: () => void
}

export async function startCapture(
  deviceId: string | undefined,
  onChunk: (samples: Float32Array, sampleRate: number) => void
): Promise<CaptureHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      channelCount: 1,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false
    }
  })

  const audioContext = new AudioContext({ sampleRate: SAMPLE_RATE })
  const workletUrl = URL.createObjectURL(
    new Blob([WORKLET_SOURCE], { type: 'application/javascript' })
  )
  await audioContext.audioWorklet.addModule(workletUrl)

  const source = audioContext.createMediaStreamSource(stream)
  const node = new AudioWorkletNode(audioContext, 'forwarder')
  const silentSink = audioContext.createGain()
  silentSink.gain.value = 0
  source.connect(node)
  node.connect(silentSink)
  silentSink.connect(audioContext.destination)

  let frames: Float32Array[] = []
  let bufferedSamples = 0
  let silentSamples = 0
  let hasVoicedAudio = false

  const flush = (): void => {
    if (hasVoicedAudio && bufferedSamples >= MIN_CHUNK_SECONDS * SAMPLE_RATE) {
      const merged = new Float32Array(bufferedSamples)
      let offset = 0
      for (const frame of frames) {
        merged.set(frame, offset)
        offset += frame.length
      }
      onChunk(merged, SAMPLE_RATE)
    }
    frames = []
    bufferedSamples = 0
    silentSamples = 0
    hasVoicedAudio = false
  }

  node.port.onmessage = (event: MessageEvent<Float32Array>): void => {
    const frame = event.data
    frames.push(frame)
    bufferedSamples += frame.length

    let sumSquares = 0
    for (let i = 0; i < frame.length; i++) sumSquares += frame[i] * frame[i]
    const rms = Math.sqrt(sumSquares / frame.length)

    if (rms >= ENERGY_THRESHOLD) {
      hasVoicedAudio = true
      silentSamples = 0
    } else {
      silentSamples += frame.length
    }

    const bufferedSeconds = bufferedSamples / SAMPLE_RATE
    const silentSeconds = silentSamples / SAMPLE_RATE

    if (
      (hasVoicedAudio && silentSeconds >= SILENCE_HANGOVER_SECONDS) ||
      bufferedSeconds >= MAX_CHUNK_SECONDS
    ) {
      flush()
    }
  }

  return {
    stop: () => {
      flush()
      node.port.onmessage = null
      source.disconnect()
      node.disconnect()
      silentSink.disconnect()
      stream.getTracks().forEach((track) => track.stop())
      audioContext.close()
      URL.revokeObjectURL(workletUrl)
    }
  }
}

export async function listAudioInputDevices(): Promise<MediaDeviceInfo[]> {
  // Device labels are only populated once mic permission has been granted,
  // so request it first if we haven't already.
  const probe = await navigator.mediaDevices.getUserMedia({ audio: true })
  probe.getTracks().forEach((track) => track.stop())

  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices.filter((d) => d.kind === 'audioinput')
}
