const ONES: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19
}

const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90
}

export interface NumberParseResult {
  value: number
  tokensConsumed: number
}

// Parses a cardinal number (digits or spoken words, up to a few hundred —
// enough range for any chapter or verse number in the Bible) starting at
// `start`. Returns null if `tokens[start]` isn't the start of a number.
export function parseNumberWords(tokens: string[], start: number): NumberParseResult | null {
  const first = tokens[start]
  if (first === undefined) return null

  if (/^\d+$/.test(first)) {
    return { value: parseInt(first, 10), tokensConsumed: 1 }
  }

  let i = start
  let value = 0
  let matched = false

  if (ONES[tokens[i]] !== undefined && tokens[i + 1] === 'hundred') {
    value += ONES[tokens[i]] * 100
    i += 2
    matched = true
    if (tokens[i] === 'and') i += 1
  }

  if (TENS[tokens[i]] !== undefined) {
    value += TENS[tokens[i]]
    i += 1
    matched = true
    if (ONES[tokens[i]] !== undefined && ONES[tokens[i]] < 10) {
      value += ONES[tokens[i]]
      i += 1
    }
  } else if (ONES[tokens[i]] !== undefined) {
    value += ONES[tokens[i]]
    i += 1
    matched = true
  }

  if (!matched) return null
  return { value, tokensConsumed: i - start }
}
