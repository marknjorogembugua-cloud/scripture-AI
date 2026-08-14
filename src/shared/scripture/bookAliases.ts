// Canonical book ids match the world-english-bible package's json filenames
// (e.g. `1corinthians` -> json/1corinthians.json), so bible/lookup.ts can use
// the id directly as a file key.

export interface BookEntry {
  id: string
  name: string
  aliases: string[]
}

function numberedAliases(base: string, n: 1 | 2 | 3): string[] {
  const word = n === 1 ? ['first', 'one'] : n === 2 ? ['second', 'two'] : ['third', 'three']
  return [`${n} ${base}`, ...word.map((w) => `${w} ${base}`)]
}

export const BOOKS: BookEntry[] = [
  { id: 'genesis', name: 'Genesis', aliases: ['genesis'] },
  { id: 'exodus', name: 'Exodus', aliases: ['exodus'] },
  { id: 'leviticus', name: 'Leviticus', aliases: ['leviticus'] },
  { id: 'numbers', name: 'Numbers', aliases: ['numbers'] },
  { id: 'deuteronomy', name: 'Deuteronomy', aliases: ['deuteronomy'] },
  { id: 'joshua', name: 'Joshua', aliases: ['joshua'] },
  { id: 'judges', name: 'Judges', aliases: ['judges'] },
  { id: 'ruth', name: 'Ruth', aliases: ['ruth'] },
  { id: '1samuel', name: '1 Samuel', aliases: numberedAliases('samuel', 1) },
  { id: '2samuel', name: '2 Samuel', aliases: numberedAliases('samuel', 2) },
  { id: '1kings', name: '1 Kings', aliases: numberedAliases('kings', 1) },
  { id: '2kings', name: '2 Kings', aliases: numberedAliases('kings', 2) },
  { id: '1chronicles', name: '1 Chronicles', aliases: numberedAliases('chronicles', 1) },
  { id: '2chronicles', name: '2 Chronicles', aliases: numberedAliases('chronicles', 2) },
  { id: 'ezra', name: 'Ezra', aliases: ['ezra'] },
  { id: 'nehemiah', name: 'Nehemiah', aliases: ['nehemiah'] },
  { id: 'esther', name: 'Esther', aliases: ['esther'] },
  { id: 'job', name: 'Job', aliases: ['job'] },
  { id: 'psalms', name: 'Psalms', aliases: ['psalms', 'psalm'] },
  { id: 'proverbs', name: 'Proverbs', aliases: ['proverbs'] },
  { id: 'ecclesiastes', name: 'Ecclesiastes', aliases: ['ecclesiastes'] },
  {
    id: 'songofsolomon',
    name: 'Song of Solomon',
    aliases: ['song of solomon', 'song of songs', 'canticles']
  },
  { id: 'isaiah', name: 'Isaiah', aliases: ['isaiah'] },
  { id: 'jeremiah', name: 'Jeremiah', aliases: ['jeremiah'] },
  { id: 'lamentations', name: 'Lamentations', aliases: ['lamentations'] },
  { id: 'ezekiel', name: 'Ezekiel', aliases: ['ezekiel'] },
  { id: 'daniel', name: 'Daniel', aliases: ['daniel'] },
  { id: 'hosea', name: 'Hosea', aliases: ['hosea'] },
  { id: 'joel', name: 'Joel', aliases: ['joel'] },
  { id: 'amos', name: 'Amos', aliases: ['amos'] },
  { id: 'obadiah', name: 'Obadiah', aliases: ['obadiah'] },
  { id: 'jonah', name: 'Jonah', aliases: ['jonah'] },
  { id: 'micah', name: 'Micah', aliases: ['micah'] },
  { id: 'nahum', name: 'Nahum', aliases: ['nahum'] },
  { id: 'habakkuk', name: 'Habakkuk', aliases: ['habakkuk'] },
  { id: 'zephaniah', name: 'Zephaniah', aliases: ['zephaniah'] },
  { id: 'haggai', name: 'Haggai', aliases: ['haggai'] },
  { id: 'zechariah', name: 'Zechariah', aliases: ['zechariah'] },
  { id: 'malachi', name: 'Malachi', aliases: ['malachi'] },
  { id: 'matthew', name: 'Matthew', aliases: ['matthew'] },
  { id: 'mark', name: 'Mark', aliases: ['mark'] },
  { id: 'luke', name: 'Luke', aliases: ['luke'] },
  { id: 'john', name: 'John', aliases: ['john'] },
  { id: 'acts', name: 'Acts', aliases: ['acts'] },
  { id: 'romans', name: 'Romans', aliases: ['romans'] },
  { id: '1corinthians', name: '1 Corinthians', aliases: numberedAliases('corinthians', 1) },
  { id: '2corinthians', name: '2 Corinthians', aliases: numberedAliases('corinthians', 2) },
  { id: 'galatians', name: 'Galatians', aliases: ['galatians'] },
  { id: 'ephesians', name: 'Ephesians', aliases: ['ephesians'] },
  { id: 'philippians', name: 'Philippians', aliases: ['philippians'] },
  { id: 'colossians', name: 'Colossians', aliases: ['colossians'] },
  {
    id: '1thessalonians',
    name: '1 Thessalonians',
    aliases: numberedAliases('thessalonians', 1)
  },
  {
    id: '2thessalonians',
    name: '2 Thessalonians',
    aliases: numberedAliases('thessalonians', 2)
  },
  { id: '1timothy', name: '1 Timothy', aliases: numberedAliases('timothy', 1) },
  { id: '2timothy', name: '2 Timothy', aliases: numberedAliases('timothy', 2) },
  { id: 'titus', name: 'Titus', aliases: ['titus'] },
  { id: 'philemon', name: 'Philemon', aliases: ['philemon'] },
  { id: 'hebrews', name: 'Hebrews', aliases: ['hebrews'] },
  { id: 'james', name: 'James', aliases: ['james'] },
  { id: '1peter', name: '1 Peter', aliases: numberedAliases('peter', 1) },
  { id: '2peter', name: '2 Peter', aliases: numberedAliases('peter', 2) },
  { id: '1john', name: '1 John', aliases: numberedAliases('john', 1) },
  { id: '2john', name: '2 John', aliases: numberedAliases('john', 2) },
  { id: '3john', name: '3 John', aliases: numberedAliases('john', 3) },
  { id: 'jude', name: 'Jude', aliases: ['jude'] },
  { id: 'revelation', name: 'Revelation', aliases: ['revelation', 'revelations'] }
]

export interface BookAliasEntry {
  tokens: string[]
  bookId: string
}

// Sorted longest-alias-first so multi-word aliases (e.g. "song of solomon")
// are tried before any shorter alias that could be a prefix match.
export const BOOK_ALIAS_ENTRIES: BookAliasEntry[] = BOOKS.flatMap((book) =>
  book.aliases.map((alias) => ({ tokens: alias.split(' '), bookId: book.id }))
).sort((a, b) => b.tokens.length - a.tokens.length)

export const BOOK_ALIASES_BY_FIRST_TOKEN: Map<string, BookAliasEntry[]> = (() => {
  const map = new Map<string, BookAliasEntry[]>()
  for (const entry of BOOK_ALIAS_ENTRIES) {
    const first = entry.tokens[0]
    const list = map.get(first) ?? []
    list.push(entry)
    map.set(first, list)
  }
  return map
})()

export const BOOKS_BY_ID: Map<string, BookEntry> = new Map(BOOKS.map((b) => [b.id, b]))
