/**
 * Zhuyin reading buffer modeled on real 注音 IMEs.
 *
 * Slot replacement follows libchewing's Syllable::update and McBopomofo's
 * BopomofoSyllable::operator+= : each of 聲母 / 介音 / 韻母 / 聲調 holds at most
 * one symbol, and a later key of the same kind overwrites that slot.
 *
 * Backspace follows libchewing Syllable::pop and McBopomofo
 * BopomofoReadingBuffer::backspace: remove the last filled slot in canonical
 * order (tone, then 韻母, then 介音, then 聲母), not the most recently typed key.
 *
 * Tone commit follows McBopomofo KeyHandler: ˊˇˋ˙ commit a non-empty reading;
 * Space commits first tone. A tone-only buffer does not commit.
 *
 * 大千 (Standard) layout is one symbol per key. ㄐㄑㄒ + ㄨ is left as typed;
 * the ㄩ rewrite belongs to Hanyu Pinyin, not this layout.
 */

export type SlotKind = 'initial' | 'medial' | 'rime' | 'tone';

export interface ReadingBuffer {
  initial: string | null;
  medial: string | null;
  rime: string | null;
  tone: string | null;
}

export const INITIALS = 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ';
export const MEDIALS = 'ㄧㄨㄩ';
export const RIMES = 'ㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';
export const TONE_MARKS = 'ˊˇˋ˙';
export const FIRST_TONE = '_';

/** 大千 / Standard layout, matching libchewing standard.rs and McBopomofo StandardLayout. */
export const DACHEN_KEY_TO_ZHUYIN: Record<string, string> = {
  '1': 'ㄅ', q: 'ㄆ', a: 'ㄇ', z: 'ㄈ',
  '2': 'ㄉ', w: 'ㄊ', s: 'ㄋ', x: 'ㄌ',
  e: 'ㄍ', d: 'ㄎ', c: 'ㄏ',
  r: 'ㄐ', f: 'ㄑ', v: 'ㄒ',
  '5': 'ㄓ', t: 'ㄔ', g: 'ㄕ', b: 'ㄖ',
  y: 'ㄗ', h: 'ㄘ', n: 'ㄙ',
  u: 'ㄧ', j: 'ㄨ', m: 'ㄩ',
  '8': 'ㄚ', i: 'ㄛ', k: 'ㄜ', ',': 'ㄝ',
  '9': 'ㄞ', o: 'ㄟ', l: 'ㄠ', '.': 'ㄡ',
  '0': 'ㄢ', p: 'ㄣ', ';': 'ㄤ', '/': 'ㄥ', '-': 'ㄦ',
  '6': 'ˊ', '3': 'ˇ', '4': 'ˋ', '7': '˙',
};

const ZHUYIN_TO_DACHEN: Record<string, string> = Object.fromEntries(
  Object.entries(DACHEN_KEY_TO_ZHUYIN).map(([key, symbol]) => [symbol, key]),
);

export function emptyBuffer(): ReadingBuffer {
  return { initial: null, medial: null, rime: null, tone: null };
}

export function cloneBuffer(buffer: ReadingBuffer): ReadingBuffer {
  return { ...buffer };
}

export function isEmpty(buffer: ReadingBuffer): boolean {
  return !buffer.initial && !buffer.medial && !buffer.rime && !buffer.tone;
}

export function hasPhonetic(buffer: ReadingBuffer): boolean {
  return Boolean(buffer.initial || buffer.medial || buffer.rime);
}

export function slotKind(symbol: string): SlotKind | null {
  if (symbol.length !== 1) return null;
  if (INITIALS.includes(symbol)) return 'initial';
  if (MEDIALS.includes(symbol)) return 'medial';
  if (RIMES.includes(symbol)) return 'rime';
  if (TONE_MARKS.includes(symbol) || symbol === FIRST_TONE || symbol === ' ') return 'tone';
  return null;
}

export function normalizeTone(symbol: string): string {
  if (symbol === ' ' || symbol === FIRST_TONE) return FIRST_TONE;
  return symbol;
}

/** Map a KeyboardEvent.key to a Zhuyin symbol, Space, or null if unused. */
export function keyToSymbol(key: string): string | null {
  if (key === ' ' || key === 'Spacebar') return ' ';
  if (slotKind(key)) return key;
  const mapped = DACHEN_KEY_TO_ZHUYIN[key] ?? DACHEN_KEY_TO_ZHUYIN[key.toLowerCase()];
  return mapped ?? null;
}

export function composedPhonetic(buffer: ReadingBuffer): string {
  return `${buffer.initial ?? ''}${buffer.medial ?? ''}${buffer.rime ?? ''}`;
}

export function composedReading(buffer: ReadingBuffer, tone: string | null = buffer.tone): string {
  const phonetic = composedPhonetic(buffer);
  if (!phonetic) return '';
  if (!tone) return phonetic;
  return `${phonetic}${normalizeTone(tone)}`;
}

export function insertSymbol(buffer: ReadingBuffer, symbol: string): ReadingBuffer {
  const kind = slotKind(symbol);
  if (!kind || kind === 'tone') return buffer;
  const next = cloneBuffer(buffer);
  next[kind] = symbol;
  // A new phonetic key after a stored tone drops the tone, matching libchewing Standard.
  next.tone = null;
  return next;
}

export function setTone(buffer: ReadingBuffer, tone: string): ReadingBuffer {
  const next = cloneBuffer(buffer);
  next.tone = normalizeTone(tone);
  return next;
}

/** Remove the last filled slot in canonical syllable order. */
export function popSlot(buffer: ReadingBuffer): ReadingBuffer {
  const next = cloneBuffer(buffer);
  if (next.tone) {
    next.tone = null;
    return next;
  }
  if (next.rime) {
    next.rime = null;
    return next;
  }
  if (next.medial) {
    next.medial = null;
    return next;
  }
  if (next.initial) {
    next.initial = null;
    return next;
  }
  return next;
}

export function parseReading(reading: string): ReadingBuffer {
  const buffer = emptyBuffer();
  for (let i = 0; i < reading.length; i++) {
    const symbol = reading[i];
    const kind = slotKind(symbol);
    if (!kind) continue;
    if (kind === 'tone') buffer.tone = normalizeTone(symbol);
    else buffer[kind] = symbol;
  }
  return buffer;
}

export interface SyllableSpan {
  start: number;
  end: number;
  reading: string;
}

const TONE_ENDINGS = new Set(TONE_MARKS.split('').concat(FIRST_TONE));

/** Split a concatenated Zhuyin pronunciation into syllables ending in a tone or `_`. */
export function splitPronunciation(pronunciation: string): SyllableSpan[] {
  const spans: SyllableSpan[] = [];
  let start = 0;
  for (let i = 0; i < pronunciation.length; i++) {
    if (TONE_ENDINGS.has(pronunciation[i])) {
      spans.push({
        start,
        end: i,
        reading: pronunciation.slice(start, i + 1),
      });
      start = i + 1;
    }
  }
  if (start < pronunciation.length) {
    spans.push({
      start,
      end: pronunciation.length - 1,
      reading: pronunciation.slice(start),
    });
  }
  return spans;
}

export function readingsMatch(committed: string, expected: string): boolean {
  return committed === expected;
}

/**
 * Mark each expected letter against the committed reading, slot by slot.
 * Extra committed slots make the syllable wrong even if every expected letter matched.
 */
export function gradeSyllable(expected: string, committed: string): boolean[] {
  const expectedLetters = expected.split('');
  const expectedBuf = parseReading(expected);
  const committedBuf = parseReading(committed);
  const grades = expectedLetters.map((letter) => {
    const kind = slotKind(letter);
    if (!kind) return false;
    if (kind === 'tone') {
      return normalizeTone(letter) === (committedBuf.tone ?? '');
    }
    return committedBuf[kind] === letter;
  });
  if (readingsMatch(committed, expected)) return grades.map(() => true);
  if (grades.every(Boolean)) {
    grades[0] = false;
  }
  return grades;
}

export function dachenKeyFor(symbol: string): string | undefined {
  return ZHUYIN_TO_DACHEN[symbol];
}

export type ApplyResult =
  | { type: 'ignore' }
  | { type: 'update'; buffer: ReadingBuffer; replaced: boolean }
  | { type: 'commit'; buffer: ReadingBuffer; reading: string };

export function applySymbol(buffer: ReadingBuffer, symbol: string): ApplyResult {
  if (symbol === ' ' || symbol === FIRST_TONE) {
    if (!hasPhonetic(buffer)) return { type: 'ignore' };
    const committed = setTone(buffer, FIRST_TONE);
    return { type: 'commit', buffer: committed, reading: composedReading(committed) };
  }

  const kind = slotKind(symbol);
  if (!kind) return { type: 'ignore' };

  if (kind === 'tone') {
    if (!hasPhonetic(buffer)) return { type: 'ignore' };
    const committed = setTone(buffer, symbol);
    return { type: 'commit', buffer: committed, reading: composedReading(committed) };
  }

  const replaced = buffer[kind] !== null;
  return { type: 'update', buffer: insertSymbol(buffer, symbol), replaced };
}
