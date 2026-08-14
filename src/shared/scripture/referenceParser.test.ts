import { describe, expect, it } from 'vitest'
import { findScriptureReferences } from './referenceParser'

describe('findScriptureReferences', () => {
  it('detects digit colon form', () => {
    const [ref] = findScriptureReferences('Turn with me to John 3:16 this morning')
    expect(ref).toMatchObject({ book: 'john', chapter: 3, verseStart: 16, verseEnd: undefined })
    expect(ref.confidence).toBeGreaterThan(0.9)
  })

  it('detects spoken "chapter ... verse ..." form', () => {
    const [ref] = findScriptureReferences('Romans chapter eight verse twenty eight')
    expect(ref).toMatchObject({ book: 'romans', chapter: 8, verseStart: 28 })
  })

  it('detects verse ranges with "through"', () => {
    const [ref] = findScriptureReferences('1 Corinthians chapter 13 verse 4 through 7')
    expect(ref).toMatchObject({ book: '1corinthians', chapter: 13, verseStart: 4, verseEnd: 7 })
  })

  it('detects "First Corinthians" spoken as ordinal words', () => {
    const [ref] = findScriptureReferences('turn to First Corinthians 13:4')
    expect(ref).toMatchObject({ book: '1corinthians', chapter: 13, verseStart: 4 })
  })

  it('handles Psalm/Psalms alias and three-digit verse numbers', () => {
    const [ref] = findScriptureReferences('Psalm 119:105')
    expect(ref).toMatchObject({ book: 'psalms', chapter: 119, verseStart: 105 })
  })

  it('handles multi-word book aliases', () => {
    const [ref] = findScriptureReferences('Song of Solomon chapter 2 verse 1')
    expect(ref).toMatchObject({ book: 'songofsolomon', chapter: 2, verseStart: 1 })
  })

  it('does not fire on a bare chapter number with no verse keyword or colon', () => {
    const results = findScriptureReferences('There are 5 people in Matthew chapter 5 waiting')
    expect(results).toHaveLength(0)
  })

  it('does not fire on prose that merely mentions a book name', () => {
    const results = findScriptureReferences('The book of John is a great place to start reading')
    expect(results).toHaveLength(0)
  })

  it('finds multiple references in one segment', () => {
    const results = findScriptureReferences(
      'Compare John 3:16 with Romans chapter 5 verse 8 in your notes'
    )
    expect(results).toHaveLength(2)
    expect(results[0].book).toBe('john')
    expect(results[1].book).toBe('romans')
  })

  it('rejects out-of-range chapter/verse numbers', () => {
    const results = findScriptureReferences('John chapter 999 verse 1')
    expect(results).toHaveLength(0)
  })
})
