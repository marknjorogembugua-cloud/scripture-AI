import { createRequire } from 'node:module'
import { BOOKS, BOOKS_BY_ID } from '../scripture/bookAliases'
import type { VerseRef, VerseText } from '../ipcContract'

// world-english-bible ships plain .json files with no package "exports"
// map for them, so resolve their on-disk path via require and read/parse
// directly rather than trying to import them as ES modules.
const require = createRequire(import.meta.url)

interface RawEntry {
  type: string
  chapterNumber?: number
  verseNumber?: number
  sectionNumber?: number
  value?: string
}

const TEXT_TYPES = new Set(['paragraph text', 'line text'])

const bookCache = new Map<string, RawEntry[]>()

function loadBook(bookId: string): RawEntry[] {
  const cached = bookCache.get(bookId)
  if (cached) return cached
  const path = require.resolve(`world-english-bible/json/${bookId}.json`)
  const data = require(path) as RawEntry[]
  bookCache.set(bookId, data)
  return data
}

function verseText(bookId: string, chapter: number, verse: number): string | null {
  const entries = loadBook(bookId)
  const parts = entries
    .filter(
      (e) =>
        TEXT_TYPES.has(e.type) &&
        e.chapterNumber === chapter &&
        e.verseNumber === verse &&
        e.value !== undefined
    )
    .sort((a, b) => (a.sectionNumber ?? 0) - (b.sectionNumber ?? 0))
    .map((e) => e.value!.trim())

  return parts.length > 0 ? parts.join(' ') : null
}

export interface FlatVerse {
  book: string
  chapter: number
  verse: number
  text: string
}

let allVersesCache: FlatVerse[] | null = null

// Every verse in the bundled Bible, flattened. Used by the quote-matching
// index (shared/scripture/quoteIndex.ts) — building that index needs the
// whole text, not one-off lookups, so this groups each book's entries by
// (chapter, verse) in a single pass rather than calling verseText() ~31,000
// times.
export function getAllVerses(): FlatVerse[] {
  if (allVersesCache) return allVersesCache

  const result: FlatVerse[] = []
  for (const book of BOOKS) {
    const entries = loadBook(book.id)
    const grouped = new Map<string, { chapter: number; verse: number; parts: [number, string][] }>()

    for (const e of entries) {
      if (!TEXT_TYPES.has(e.type) || e.chapterNumber === undefined || e.verseNumber === undefined || e.value === undefined) {
        continue
      }
      const key = `${e.chapterNumber}:${e.verseNumber}`
      let group = grouped.get(key)
      if (!group) {
        group = { chapter: e.chapterNumber, verse: e.verseNumber, parts: [] }
        grouped.set(key, group)
      }
      group.parts.push([e.sectionNumber ?? 0, e.value.trim()])
    }

    for (const { chapter, verse, parts } of grouped.values()) {
      const text = parts
        .sort((a, b) => a[0] - b[0])
        .map(([, v]) => v)
        .join(' ')
      result.push({ book: book.id, chapter, verse, text })
    }
  }

  allVersesCache = result
  return result
}

function formatReference(ref: VerseRef, bookName: string): string {
  const range = ref.verseEnd && ref.verseEnd !== ref.verseStart ? `-${ref.verseEnd}` : ''
  return `${bookName} ${ref.chapter}:${ref.verseStart}${range}`
}

// Resolves a {book, chapter, verse[range]} reference to display text using
// the bundled World English Bible (public domain). Returns null if the
// book id is unknown or the chapter/verse doesn't exist in the text.
export function lookupVerse(ref: VerseRef): VerseText | null {
  const book = BOOKS_BY_ID.get(ref.book)
  if (!book) return null

  const end = ref.verseEnd ?? ref.verseStart
  const pieces: string[] = []
  for (let v = ref.verseStart; v <= end; v++) {
    const text = verseText(ref.book, ref.chapter, v)
    if (text === null) {
      if (pieces.length === 0) return null // no verses found at all
      break // partial range (e.g. asked for more verses than the chapter has)
    }
    pieces.push(text)
  }

  return {
    ...ref,
    reference: formatReference(ref, book.name),
    text: pieces.join(' '),
    translation: 'World English Bible'
  }
}
