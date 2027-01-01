import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { WordObj } from './utils.ts';
import {
  evaluateWordCorrect,
  shouldIgnoreModifierEvent,
  shouldStartCountdown,
  startsNewLine,
  undoIncorrectWordScore,
} from './gameSession.ts';
import { applySymbol, emptyBuffer } from './zhuyin/readingBuffer.ts';

function wordWith(flags: Array<boolean | null>): WordObj {
  return {
    word: '測試',
    pronunciation: 'ㄘㄜˋㄕˋ',
    isCorrect: null,
    isSkip: false,
    letterArr: flags.map((isCorrect, index) => ({
      letter: String(index),
      isCorrect,
      current: false,
    })),
  };
}

describe('game session rules', () => {
  it('ignores Ctrl, Cmd, and Alt chords so shortcuts do not type Zhuyin', () => {
    assert.equal(shouldIgnoreModifierEvent({ metaKey: true }), true);
    assert.equal(shouldIgnoreModifierEvent({ ctrlKey: true }), true);
    assert.equal(shouldIgnoreModifierEvent({ altKey: true }), true);
    assert.equal(shouldIgnoreModifierEvent({}), false);
  });

  it('starts the countdown only after a real reading-buffer update', () => {
    assert.equal(shouldStartCountdown('update'), true);
    assert.equal(shouldStartCountdown('ignore'), false);
    assert.equal(shouldStartCountdown('commit'), false);
    assert.equal(applySymbol(emptyBuffer(), ' ').type, 'ignore');
    assert.equal(applySymbol(emptyBuffer(), 'ˇ').type, 'ignore');
    assert.equal(applySymbol(emptyBuffer(), 'ㄅ').type, 'update');
  });

  it('subtracts a wrong word from the incorrect score when backing into it', () => {
    assert.deepEqual(undoIncorrectWordScore([4, 6], 2), [4, 4]);
    assert.deepEqual(undoIncorrectWordScore([4, 1], 2), [4, 0]);
  });

  it('keeps a word unfinished when a later syllable is reopened after an earlier error', () => {
    assert.equal(evaluateWordCorrect(wordWith([false, false, null, null])), null);
    assert.equal(evaluateWordCorrect(wordWith([true, true, false, false])), false);
    assert.equal(evaluateWordCorrect(wordWith([true, true, true, true])), true);
  });

  it('detects a line wrap from adjacent word-box offsetTop values', () => {
    const tops = [10, 10, 10, 105, 105, 200];
    assert.equal(startsNewLine(tops, 3), true);
    assert.equal(startsNewLine(tops, 2), false);
    assert.equal(startsNewLine(tops, 5), true);
  });
});
