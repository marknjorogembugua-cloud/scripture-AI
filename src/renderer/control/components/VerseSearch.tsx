import { useState } from 'react'
import { BOOKS } from '@shared/scripture/bookAliases'
import type { VerseText } from '@shared/ipcContract'
import { api } from '../api'

export function VerseSearch({ onPush }: { onPush: (verse: VerseText) => void }) {
  const [book, setBook] = useState(BOOKS[0].id)
  const [chapter, setChapter] = useState('1')
  const [verseStart, setVerseStart] = useState('1')
  const [verseEnd, setVerseEnd] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSearch(): Promise<void> {
    setError(null)
    setBusy(true)
    try {
      const result = await api.searchVerse({
        book,
        chapter: Number(chapter),
        verseStart: Number(verseStart),
        verseEnd: verseEnd ? Number(verseEnd) : undefined
      })
      if (!result) {
        setError('No verse found for that reference.')
        return
      }
      onPush(result)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="panel verse-search">
      <h2>Manual Lookup</h2>
      <div className="verse-search-form">
        <select value={book} onChange={(e) => setBook(e.target.value)}>
          {BOOKS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          placeholder="Ch."
          value={chapter}
          onChange={(e) => setChapter(e.target.value)}
        />
        <input
          type="number"
          min={1}
          placeholder="Verse"
          value={verseStart}
          onChange={(e) => setVerseStart(e.target.value)}
        />
        <input
          type="number"
          min={1}
          placeholder="End (opt.)"
          value={verseEnd}
          onChange={(e) => setVerseEnd(e.target.value)}
        />
        <button className="primary" disabled={busy} onClick={handleSearch}>
          Push to Display
        </button>
      </div>
      {error && <p className="error-hint">{error}</p>}
    </div>
  )
}
