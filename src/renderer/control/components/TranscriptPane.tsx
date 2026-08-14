import { useEffect, useRef } from 'react'
import type { TranscriptSegment } from '@shared/ipcContract'

export function TranscriptPane({ segments }: { segments: TranscriptSegment[] }) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [segments])

  return (
    <div className="panel transcript-pane">
      <h2>Live Transcript</h2>
      <div className="transcript-scroll" ref={scrollRef}>
        {segments.length === 0 && <p className="empty-hint">Start listening to see transcript here…</p>}
        {segments.map((s) => (
          <p key={s.id} className="transcript-line">
            {s.text}
          </p>
        ))}
      </div>
    </div>
  )
}
