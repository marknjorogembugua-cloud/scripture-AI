import { describe, expect, it } from 'vitest'
import { lookupVerse } from './lookup'

describe('lookupVerse', () => {
  it('resolves a well-known single verse', () => {
    const result = lookupVerse({ book: 'john', chapter: 3, verseStart: 16 })
    expect(result).not.toBeNull()
    expect(result!.reference).toBe('John 3:16')
    expect(result!.text).toMatch(/For God so loved the world/i)
    expect(result!.translation).toBe('World English Bible')
  })

  it('resolves a verse range and joins the text', () => {
    const result = lookupVerse({ book: 'psalms', chapter: 23, verseStart: 1, verseEnd: 2 })
    expect(result).not.toBeNull()
    expect(result!.reference).toBe('Psalms 23:1-2')
    expect(result!.text).toMatch(/shepherd/i)
    expect(result!.text).toMatch(/green pastures/i)
  })

  it('resolves poetry books that use line-text entries (Psalms)', () => {
    const result = lookupVerse({ book: 'psalms', chapter: 119, verseStart: 105 })
    expect(result).not.toBeNull()
    expect(result!.text.length).toBeGreaterThan(0)
  })

  it('returns null for an unknown book id', () => {
    expect(lookupVerse({ book: 'notabook', chapter: 1, verseStart: 1 })).toBeNull()
  })

  it('returns null for a verse that does not exist', () => {
    expect(lookupVerse({ book: 'john', chapter: 3, verseStart: 9999 })).toBeNull()
  })
})
