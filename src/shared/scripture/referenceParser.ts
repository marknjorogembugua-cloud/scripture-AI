import { BOOK_ALIASES_BY_FIRST_TOKEN, type BookAliasEntry } from './bookAliases'
import { parseNumberWords } from './numberWords'

export interface ParsedReference {
  book: string // canonical book id, see bookAliases.ts
  chapter: number
  verseStart: number
  verseEnd?: number
  confidence: number
  matchedText: string
}

const MAX_CHAPTER_OR_VERSE = 176 // Psalm 119 has 176 verses, the longest chapter in the Bible

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9:]+/g, ' ')
    .replace(/:/g, ' : ')
    .split(/\s+/)
    .filter(Boolean)
}

function matchBookAlias(tokens: string[], i: number): BookAliasEntry | null {
  const candidates = BOOK_ALIASES_BY_FIRST_TOKEN.get(tokens[i])
  if (!candidates) return null
  for (const entry of candidates) {
    if (entry.tokens.every((t, offset) => tokens[i + offset] === t)) {
      return entry
    }
  }
  return null
}

// Detects explicit scripture references in already-transcribed text, e.g.
// "turn with me to John 3:16" or "Romans chapter 8 verse 28 through 30".
// Scripture quoted without a spoken reference is not detected (phase 2).
export function findScriptureReferences(text: string): ParsedReference[] {
  const tokens = tokenize(text)
  const results: ParsedReference[] = []
  let i = 0

  while (i < tokens.length) {
    const bookMatch = matchBookAlias(tokens, i)
    if (!bookMatch) {
      i += 1
      continue
    }

    const matchStart = i
    let cursor = i + bookMatch.tokens.length

    if (tokens[cursor] === 'chapter') cursor += 1
    const chapterResult = parseNumberWords(tokens, cursor)
    if (!chapterResult || chapterResult.value < 1 || chapterResult.value > MAX_CHAPTER_OR_VERSE) {
      i = matchStart + 1
      continue
    }
    cursor += chapterResult.tokensConsumed

    let usedColon = false
    if (tokens[cursor] === ':') {
      usedColon = true
      cursor += 1
    } else if (tokens[cursor] === 'verse' || tokens[cursor] === 'verses') {
      cursor += 1
    } else {
      // No colon and no "verse"/"verses" keyword directly after the chapter
      // number — too ambiguous to trust (could just be prose mentioning a
      // chapter number), so don't emit a candidate for this book mention.
      i = matchStart + 1
      continue
    }

    const verseResult = parseNumberWords(tokens, cursor)
    if (!verseResult || verseResult.value < 1 || verseResult.value > MAX_CHAPTER_OR_VERSE) {
      i = matchStart + 1
      continue
    }
    cursor += verseResult.tokensConsumed

    let verseEnd: number | undefined
    if (tokens[cursor] === 'through' || tokens[cursor] === 'to' || tokens[cursor] === '-') {
      const rangeEnd = parseNumberWords(tokens, cursor + 1)
      if (rangeEnd && rangeEnd.value >= verseResult.value && rangeEnd.value <= MAX_CHAPTER_OR_VERSE) {
        verseEnd = rangeEnd.value
        cursor += 1 + rangeEnd.tokensConsumed
      }
    }

    results.push({
      book: bookMatch.bookId,
      chapter: chapterResult.value,
      verseStart: verseResult.value,
      verseEnd,
      confidence: usedColon ? 0.95 : 0.85,
      matchedText: tokens.slice(matchStart, cursor).join(' ')
    })

    i = cursor
  }

  return results
}
