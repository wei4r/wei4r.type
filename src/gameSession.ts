import type { WordObj } from './utils';

export function shouldIgnoreModifierEvent(event: {
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}): boolean {
  return Boolean(event.ctrlKey || event.metaKey || event.altKey);
}

/** The countdown starts only after a phonetic key actually updates the reading buffer. */
export function shouldStartCountdown(resultType: 'ignore' | 'update' | 'commit'): boolean {
  return resultType === 'update';
}

export function undoIncorrectWordScore(
  scoreboard: number[],
  wordLength: number,
): number[] {
  return [scoreboard[0], Math.max(0, scoreboard[1] - wordLength)];
}

/**
 * A word is unfinished while any letter is still null.
 * Only a fully committed word can be correct or incorrect.
 */
export function evaluateWordCorrect(wordObj: WordObj): boolean | null {
  let sawNull = false;
  let sawFalse = false;
  for (const letter of wordObj.letterArr) {
    if (letter.isCorrect === null) sawNull = true;
    else if (letter.isCorrect === false) sawFalse = true;
  }
  if (sawNull) return null;
  return !sawFalse;
}

export type LineWrapDecision =
  | { action: 'none' }
  | { action: 'record'; wordNum: number }
  | { action: 'remove'; linesToRemove: number };

/**
 * Decide what a line wrap should do.
 * The first wrap records the first-row word count.
 * Re-entering that same wrap index is a no-op.
 * A later wrap past that index removes the first row.
 */
export function decideLineWrap(
  wrapped: boolean,
  nextWordIndex: number,
  wordNum: number,
): LineWrapDecision {
  if (!wrapped) return { action: 'none' };
  if (wordNum === 0) return { action: 'record', wordNum: nextWordIndex };
  if (nextWordIndex <= wordNum) return { action: 'none' };
  return { action: 'remove', linesToRemove: wordNum };
}

export function startsNewLine(offsetTops: number[], wordIndex: number): boolean {
  if (wordIndex <= 0 || wordIndex >= offsetTops.length) return false;
  return offsetTops[wordIndex] > offsetTops[wordIndex - 1];
}

export function readWordBoxOffsetTops(root: ParentNode | null): number[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLElement>('[data-word-box]')).map(
    (box) => box.offsetTop,
  );
}
