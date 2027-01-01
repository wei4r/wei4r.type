import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applySymbol,
  composedPhonetic,
  composedReading,
  emptyBuffer,
  gradeSyllable,
  insertSymbol,
  keyToSymbol,
  parseReading,
  popSlot,
  splitPronunciation,
} from './readingBuffer.ts';

function typeSymbols(symbols: string[]): ReturnType<typeof emptyBuffer> {
  return symbols.reduce((buffer, symbol) => insertSymbol(buffer, symbol), emptyBuffer());
}

describe('Zhuyin reading buffer', () => {
  it('fills 聲母, 介音, 韻母 slots independently', () => {
    const buffer = typeSymbols(['ㄊ', 'ㄞ']);
    assert.equal(composedPhonetic(buffer), 'ㄊㄞ');
  });

  it('replaces 聲母 when that slot is already filled (ㄅ then ㄆ)', () => {
    const first = insertSymbol(emptyBuffer(), 'ㄅ');
    const replaced = applySymbol(first, 'ㄆ');
    assert.equal(replaced.type, 'update');
    if (replaced.type !== 'update') return;
    assert.equal(replaced.replaced, true);
    assert.equal(composedPhonetic(replaced.buffer), 'ㄆ');
  });

  it('replaces 韻母 when that slot is already filled (ㄢ then ㄤ)', () => {
    const first = typeSymbols(['ㄅ', 'ㄢ']);
    const replaced = applySymbol(first, 'ㄤ');
    assert.equal(replaced.type, 'update');
    if (replaced.type !== 'update') return;
    assert.equal(replaced.replaced, true);
    assert.equal(composedPhonetic(replaced.buffer), 'ㄅㄤ');
  });

  it('replaces 介音 when that slot is already filled (ㄧ then ㄨ)', () => {
    const first = typeSymbols(['ㄋ', 'ㄧ']);
    const next = insertSymbol(first, 'ㄨ');
    assert.equal(composedPhonetic(next), 'ㄋㄨ');
  });

  it('accepts an earlier slot after a later one (ㄨㄢ then ㄐ → ㄐㄨㄢ)', () => {
    const buffer = typeSymbols(['ㄨ', 'ㄢ', 'ㄐ']);
    assert.equal(composedPhonetic(buffer), 'ㄐㄨㄢ');
  });

  it('displays slots in canonical order regardless of type order', () => {
    assert.equal(composedPhonetic(typeSymbols(['ㄢ', 'ㄧ', 'ㄒ'])), 'ㄒㄧㄢ');
  });

  it('commits with ˊˇˋ˙ after a phonetic reading', () => {
    const buffer = typeSymbols(['ㄊ', 'ㄞ']);
    const result = applySymbol(buffer, 'ˊ');
    assert.equal(result.type, 'commit');
    if (result.type !== 'commit') return;
    assert.equal(result.reading, 'ㄊㄞˊ');
  });

  it('commits first tone with Space and stores `_`', () => {
    const buffer = typeSymbols(['ㄅ', 'ㄚ']);
    const result = applySymbol(buffer, ' ');
    assert.equal(result.type, 'commit');
    if (result.type !== 'commit') return;
    assert.equal(result.reading, 'ㄅㄚ_');
  });

  it('ignores Space and tone keys on an empty buffer', () => {
    assert.equal(applySymbol(emptyBuffer(), ' ').type, 'ignore');
    assert.equal(applySymbol(emptyBuffer(), 'ˋ').type, 'ignore');
  });

  it('lets a later tone replace a stored tone before commit', () => {
    const withTone = { ...typeSymbols(['ㄗ', 'ㄞ']), tone: 'ˋ' };
    const result = applySymbol(withTone, 'ˇ');
    assert.equal(result.type, 'commit');
    if (result.type !== 'commit') return;
    assert.equal(result.reading, 'ㄗㄞˇ');
  });

  it('pops the last filled slot in canonical order, not type order', () => {
    const buffer = typeSymbols(['ㄨ', 'ㄢ', 'ㄐ']);
    assert.equal(composedPhonetic(buffer), 'ㄐㄨㄢ');
    const afterRime = popSlot(buffer);
    assert.equal(composedPhonetic(afterRime), 'ㄐㄨ');
    const afterMedial = popSlot(afterRime);
    assert.equal(composedPhonetic(afterMedial), 'ㄐ');
  });

  it('maps 大千 keys to the same symbols as Zhuyin input', () => {
    assert.equal(keyToSymbol('1'), 'ㄅ');
    assert.equal(keyToSymbol('q'), 'ㄆ');
    assert.equal(keyToSymbol('0'), 'ㄢ');
    assert.equal(keyToSymbol(';'), 'ㄤ');
    assert.equal(keyToSymbol('6'), 'ˊ');
    assert.equal(keyToSymbol(' '), ' ');
    assert.equal(keyToSymbol('ㄅ'), 'ㄅ');
  });

  it('does not rewrite ㄐㄑㄒ + ㄨ to ㄩ on the 大千 layout', () => {
    assert.equal(composedPhonetic(typeSymbols(['ㄐ', 'ㄨ'])), 'ㄐㄨ');
    assert.equal(composedPhonetic(typeSymbols(['ㄑ', 'ㄨ', 'ㄢ'])), 'ㄑㄨㄢ');
  });

  it('splits concatenated pronunciations on tone marks and `_`', () => {
    const spans = splitPronunciation('ㄅㄧㄢ_ㄐㄧˊ');
    assert.deepEqual(spans.map((span) => span.reading), ['ㄅㄧㄢ_', 'ㄐㄧˊ']);
    assert.equal(spans[0].start, 0);
    assert.equal(spans[1].start, 4);
  });

  it('grades a committed syllable slot by slot', () => {
    assert.deepEqual(gradeSyllable('ㄅㄚˋ', 'ㄅㄚˋ'), [true, true, true]);
    assert.deepEqual(gradeSyllable('ㄅㄚˋ', 'ㄆㄚˋ'), [false, true, true]);
    assert.deepEqual(gradeSyllable('ㄅㄧㄢ_', 'ㄅㄢ_'), [true, false, true, true]);
  });

  it('marks an extra committed slot as a wrong syllable', () => {
    assert.deepEqual(gradeSyllable('ㄢ_', 'ㄅㄢ_'), [false, true]);
  });

  it('does not treat retyping the same slot symbol as a replacement', () => {
    const first = insertSymbol(emptyBuffer(), 'ㄅ');
    const again = applySymbol(first, 'ㄅ');
    assert.equal(again.type, 'update');
    if (again.type !== 'update') return;
    assert.equal(again.replaced, false);
    const replaced = applySymbol(again.buffer, 'ㄆ');
    assert.equal(replaced.type, 'update');
    if (replaced.type !== 'update') return;
    assert.equal(replaced.replaced, true);
  });

  it('treats a replaced-then-corrected reading as the committed result', () => {
    let buffer = insertSymbol(emptyBuffer(), 'ㄅ');
    buffer = insertSymbol(buffer, 'ㄆ');
    buffer = insertSymbol(buffer, 'ㄧ');
    buffer = insertSymbol(buffer, 'ㄢ');
    const result = applySymbol(buffer, 'ˇ');
    assert.equal(result.type, 'commit');
    if (result.type !== 'commit') return;
    assert.equal(result.reading, 'ㄆㄧㄢˇ');
    assert.equal(composedReading(parseReading('ㄆㄧㄢˇ')), 'ㄆㄧㄢˇ');
  });
});
