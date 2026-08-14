import type { VerseCandidate, VerseText } from '@shared/ipcContract'

export interface ResolvedCandidate extends VerseCandidate {
  verse: VerseText | null
}

export function CandidateQueue({
  candidates,
  onConfirm,
  onDismiss
}: {
  candidates: ResolvedCandidate[]
  onConfirm: (candidate: ResolvedCandidate) => void
  onDismiss: (candidateId: string) => void
}) {
  return (
    <div className="panel candidate-queue">
      <h2>Detected Scripture</h2>
      {candidates.length === 0 && (
        <p className="empty-hint">
          Scripture references and quoted verses heard in the transcript will appear here.
        </p>
      )}
      <ul>
        {candidates.map((c) => (
          <li key={c.id} className="candidate-item">
            <div className="candidate-header">
              <span className="candidate-title">
                <strong>{c.verse?.reference ?? `${c.book} ${c.chapter}:${c.verseStart}`}</strong>
                <span className={`match-type ${c.matchType}`}>
                  {c.matchType === 'quote' ? 'Quoted' : 'Referenced'}
                </span>
              </span>
              <span className="confidence">{Math.round(c.confidence * 100)}%</span>
            </div>
            <p className="candidate-text">{c.verse?.text ?? 'Looking up verse…'}</p>
            <div className="candidate-actions">
              <button
                className="primary"
                disabled={!c.verse}
                onClick={() => onConfirm(c)}
              >
                Display
              </button>
              <button onClick={() => onDismiss(c.id)}>Dismiss</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
