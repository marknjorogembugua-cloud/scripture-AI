import { beforeAll, describe, expect, it } from 'vitest'
import { findQuotedVerses, prewarmQuoteIndex } from './quoteIndex'

describe('findQuotedVerses', () => {
  // Building the shingle index over the whole Bible is a one-time cost
  // (roughly a second, sometimes more under sandbox I/O variance) — pay it
  // here so it doesn't eat into any individual test's default timeout.
  beforeAll(() => {
    prewarmQuoteIndex()
  }, 30000)

  it('matches a verse quoted verbatim, with no reference stated', () => {
    const [match] = findQuotedVerses(
      'For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.'
    )
    expect(match).toBeDefined()
    expect(match).toMatchObject({ book: 'john', chapter: 3, verseStart: 16 })
    expect(match.confidence).toBeGreaterThanOrEqual(0.7)
  })

  it('still matches with a couple of words substituted, simulating STT mishearing', () => {
    // Word substitutions (same word count) only corrupt shingles near the
    // change; word insertions/deletions shift alignment for everything after
    // them and are much harder for fixed-window shingling to tolerate — that's
    // a known limitation, not something this test is trying to cover.
    const [match] = findQuotedVerses(
      'For God so loved the world, that he gave his one and only son, that whoever believes in him should not perish, but has eternal life.'
    )
    expect(match).toBeDefined()
    expect(match).toMatchObject({ book: 'john', chapter: 3, verseStart: 16 })
  })

  it('matches a quote padded with surrounding sermon speech', () => {
    const [match] = findQuotedVerses(
      "and I want you to remember this, as it's written, for God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life, that's the gospel right there folks"
    )
    expect(match).toBeDefined()
    expect(match).toMatchObject({ book: 'john', chapter: 3, verseStart: 16 })
  })

  it('matches a different well-known verse (Psalm 23:1)', () => {
    const [match] = findQuotedVerses('Yahweh is my shepherd, I shall lack nothing.')
    expect(match).toBeDefined()
    expect(match).toMatchObject({ book: 'psalms', chapter: 23, verseStart: 1 })
  })

  it('does not match generic unrelated sermon speech', () => {
    const results = findQuotedVerses(
      "so this morning I want to talk to you about how our building fund is going and I need everyone to sign up for the potluck next Saturday afternoon"
    )
    expect(results).toHaveLength(0)
  })

  it('does not match a short, generic phrase', () => {
    const results = findQuotedVerses('and God said')
    expect(results).toHaveLength(0)
  })
})
