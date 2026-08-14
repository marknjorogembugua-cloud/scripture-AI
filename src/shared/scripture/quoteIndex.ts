import { getAllVerses } from '../bible/lookup'
import type { VerseRef } from '../ipcContract'

// Detects scripture quoted *without* a stated reference — e.g. the pastor
// says "For God so loved the world..." rather than "John 3:16". Explicit
// references (referenceParser.ts) are handled separately and are more
// reliable; this is a fuzzy match against the actual Bible text, so it's
// scored more conservatively (see confidence formula below).
//
// Approach: an inverted index of 5-word shingles -> verses that contain
// them, weighted by inverse document frequency (a shingle that only appears
// in one verse is much stronger evidence than one that recurs across many —
// common in scripture, e.g. repeated liturgical phrasing). A candidate
// verse's score is the coverage of its *own* shingles found in the spoken
// text, which stays robust when the transcript segment has extra sermon
// text padding the actual quote on either side.

const SHINGLE_SIZE = 4
const MIN_MATCHED_SHINGLES = 3
const MIN_COVERAGE = 0.5
const MAX_RESULTS = 3

export interface QuoteMatch extends VerseRef {
  confidence: number
  matchedText: string
}

interface VerseKey {
  book: string
  chapter: number
  verse: number
}

function verseKeyString(v: VerseKey): string {
  return `${v.book} ${v.chapter}:${v.verse}`
}

function parseVerseKeyString(key: string): VerseKey {
  const [book, rest] = key.split(' ')
  const [chapter, verse] = rest.split(':').map(Number)
  return { book, chapter, verse }
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

function shingle(tokens: string[], n: number): string[] {
  if (tokens.length < n) return []
  const result: string[] = []
  for (let i = 0; i <= tokens.length - n; i++) {
    result.push(tokens.slice(i, i + n).join(' '))
  }
  return result
}

interface QuoteIndex {
  shingleToVerses: Map<string, VerseKey[]>
  verseTotalWeight: Map<string, number>
}

function buildIndex(): QuoteIndex {
  const shingleToVerses = new Map<string, VerseKey[]>()
  const verseShingles = new Map<string, string[]>()

  for (const verse of getAllVerses()) {
    const shingles = shingle(tokenize(verse.text), SHINGLE_SIZE)
    if (shingles.length === 0) continue
    const key: VerseKey = { book: verse.book, chapter: verse.chapter, verse: verse.verse }
    const keyStr = verseKeyString(key)
    verseShingles.set(keyStr, shingles)
    for (const s of shingles) {
      let list = shingleToVerses.get(s)
      if (!list) {
        list = []
        shingleToVerses.set(s, list)
      }
      list.push(key)
    }
  }

  const verseTotalWeight = new Map<string, number>()
  for (const [keyStr, shingles] of verseShingles) {
    let total = 0
    for (const s of shingles) total += 1 / shingleToVerses.get(s)!.length
    verseTotalWeight.set(keyStr, total)
  }

  return { shingleToVerses, verseTotalWeight }
}

let indexCache: QuoteIndex | null = null

function getIndex(): QuoteIndex {
  if (!indexCache) indexCache = buildIndex()
  return indexCache
}

// Building the index takes a noticeable fraction of a second (31,000+
// verses); call this once at startup so it's already warm before the first
// transcript segment needs it, rather than stalling that first lookup.
export function prewarmQuoteIndex(): void {
  getIndex()
}

export function findQuotedVerses(text: string): QuoteMatch[] {
  const index = getIndex()
  const transcriptShingles = new Set(shingle(tokenize(text), SHINGLE_SIZE))
  if (transcriptShingles.size < MIN_MATCHED_SHINGLES) return []

  const verseWeight = new Map<string, number>()
  const verseMatchedCount = new Map<string, number>()

  for (const s of transcriptShingles) {
    const verses = index.shingleToVerses.get(s)
    if (!verses) continue
    const weight = 1 / verses.length
    for (const v of verses) {
      const keyStr = verseKeyString(v)
      verseWeight.set(keyStr, (verseWeight.get(keyStr) ?? 0) + weight)
      verseMatchedCount.set(keyStr, (verseMatchedCount.get(keyStr) ?? 0) + 1)
    }
  }

  const candidates: QuoteMatch[] = []
  for (const [keyStr, weight] of verseWeight) {
    if ((verseMatchedCount.get(keyStr) ?? 0) < MIN_MATCHED_SHINGLES) continue
    const totalWeight = index.verseTotalWeight.get(keyStr)
    if (!totalWeight) continue
    const coverage = weight / totalWeight
    if (coverage < MIN_COVERAGE) continue

    const { book, chapter, verse } = parseVerseKeyString(keyStr)
    candidates.push({
      book,
      chapter,
      verseStart: verse,
      confidence: Math.min(0.5 + coverage * 0.3, 0.8),
      matchedText: text
    })
  }

  candidates.sort((a, b) => b.confidence - a.confidence)
  return candidates.slice(0, MAX_RESULTS)
}
