import { useEffect, useRef, useState, useCallback } from "react";
import { getRandomWords, WordObj, validKeysSet } from '../utils';
import { updateCursor, resetCursorState } from "../logic";
import {
  updateWordCorrect,
  getYPosition,
  getXPosition,
  syllableSpansFor,
  setCurrentLetter,
  applyCommittedSyllable,
  clearCommittedSyllable,
} from "../logic";
import {
  applySymbol,
  emptyBuffer,
  keyToSymbol,
  popSlot,
  isEmpty,
  type ReadingBuffer,
} from "../zhuyin/readingBuffer";

type TypingState = 'idle' | 'start' | 'typing' | 'end';

const useTypingGame = () => {
  const [wordObjs, setWordObjs] = useState<WordObj[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState<number>(0);
  const [currentSyllableIndex, setCurrentSyllableIndex] = useState<number>(0);
  const [composition, setComposition] = useState<ReadingBuffer>(emptyBuffer());
  const [replacedSlot, setReplacedSlot] = useState<string | null>(null);
  const [typingState, setTypingState] = useState<TypingState>('idle');
  const [scoreboard, setScoreboard] = useState<number[]>([0,0]);
  const cursorRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<HTMLDivElement>(null);
  const [wordnum, setWordNum] = useState<number>(0);
  const [rightmost, setRightmost] = useState<number>(0);

  const finishWord = useCallback((
    updatedWordObjs: WordObj[],
    wordIndex: number,
  ): void => {
    if (updatedWordObjs[wordIndex].isCorrect) setScoreboard(prev => [prev[0]+updatedWordObjs[wordIndex].word.length, prev[1]]);
    else setScoreboard(prev => [prev[0], prev[1]+updatedWordObjs[wordIndex].word.length]);

    const nextWordIndex = wordIndex + 1;
    setCurrentWordIndex(nextWordIndex);
    setCurrentSyllableIndex(0);
    setComposition(emptyBuffer());
    setReplacedSlot(null);

    if (updatedWordObjs[nextWordIndex]) {
      updatedWordObjs[nextWordIndex] = setCurrentLetter(updatedWordObjs[nextWordIndex], 0);
    }
    setWordObjs(updatedWordObjs);

    const yPosition = getYPosition(cursorRef);
    const xPosition = getXPosition(cursorRef);

    if (wordnum > 0 && rightmost && xPosition > rightmost - 70) {
      const linesToRemove = wordnum;
      setWordNum(nextWordIndex - linesToRemove);

      setTimeout(() => {
        const newWords = getRandomWords(linesToRemove);
        setWordObjs((prev: WordObj[]) => [...prev.slice(linesToRemove), ...newWords]);
        setCurrentWordIndex((prev: number) => prev - linesToRemove);
        setCurrentSyllableIndex(0);
        resetCursorState();
        updateCursor(cursorRef);
      }, 16);
    } else if (yPosition > 297 && wordnum === 0) {
      setWordNum(wordIndex);
    }
  }, [wordnum, rightmost]);

  const handleKeyDown = useCallback((event: KeyboardEvent): void => {
    if (typingState === 'end') return;
    const { key, code } = event;
    if (gameRef.current && document.activeElement !== gameRef.current) gameRef.current.focus();
    if (code === "Slash" || key === " ") {
      event.preventDefault();
    }
    if (!validKeysSet.has(key) && key !== " ") return;
    if (wordObjs.length === 0 || !wordObjs[currentWordIndex]) return;

    if (typingState === 'idle') {
      setTypingState('start');
    }

    if (key === 'Backspace') {
      if (!isEmpty(composition)) {
        setComposition(popSlot(composition));
        setReplacedSlot(null);
        updateCursor(cursorRef);
        return;
      }

      if (currentSyllableIndex > 0) {
        const previousSyllable = currentSyllableIndex - 1;
        const updatedWordObjs = [...wordObjs];
        updatedWordObjs[currentWordIndex] = clearCommittedSyllable(updatedWordObjs[currentWordIndex], previousSyllable);
        setWordObjs(updatedWordObjs);
        setCurrentSyllableIndex(previousSyllable);
        setComposition(emptyBuffer());
        updateCursor(cursorRef);
        return;
      }

      if (currentWordIndex > 0) {
        const previousWordIndex = currentWordIndex - 1;
        const previousWord = wordObjs[previousWordIndex];

        if (!previousWord.isCorrect) {
          const spans = syllableSpansFor(previousWord);
          const lastSyllable = Math.max(spans.length - 1, 0);
          const updatedWordObjs = [...wordObjs];
          updatedWordObjs[currentWordIndex] = setCurrentLetter(updatedWordObjs[currentWordIndex], -1);
          updatedWordObjs[previousWordIndex] = clearCommittedSyllable(previousWord, lastSyllable);
          setWordObjs(updatedWordObjs);
          setCurrentWordIndex(previousWordIndex);
          setCurrentSyllableIndex(lastSyllable);
          setComposition(emptyBuffer());
        }
        updateCursor(cursorRef);
        return;
      }
      return;
    }

    const symbol = keyToSymbol(key);
    if (!symbol) return;

    const result = applySymbol(composition, symbol);
    if (result.type === 'ignore') return;

    if (result.type === 'update') {
      setComposition(result.buffer);
      setReplacedSlot(result.replaced ? symbol : null);
      updateCursor(cursorRef);
      return;
    }

    const updatedWordObjs = [...wordObjs];
    const committedWord = applyCommittedSyllable(
      updatedWordObjs[currentWordIndex],
      currentSyllableIndex,
      result.reading,
    );
    updatedWordObjs[currentWordIndex] = updateWordCorrect(committedWord);
    setComposition(emptyBuffer());
    setReplacedSlot(null);

    const spans = syllableSpansFor(updatedWordObjs[currentWordIndex]);
    if (currentSyllableIndex + 1 < spans.length) {
      const nextSyllable = currentSyllableIndex + 1;
      updatedWordObjs[currentWordIndex] = setCurrentLetter(
        updatedWordObjs[currentWordIndex],
        spans[nextSyllable].start,
      );
      setCurrentSyllableIndex(nextSyllable);
      setWordObjs(updatedWordObjs);
      updateCursor(cursorRef);
      return;
    }

    if (getXPosition(cursorRef) > rightmost) {
      setRightmost(getXPosition(cursorRef));
    }
    finishWord(updatedWordObjs, currentWordIndex);
  }, [composition, wordObjs, currentWordIndex, currentSyllableIndex, typingState, rightmost, finishWord]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    updateCursor(cursorRef);
  }, [composition, wordObjs, currentSyllableIndex]);

  const reset = (): void => {
    setWordObjs([]);
    setCurrentWordIndex(0);
    setCurrentSyllableIndex(0);
    setComposition(emptyBuffer());
    setReplacedSlot(null);
    setTypingState('idle');
    setScoreboard([0,0]);
    setWordNum(0);
    setRightmost(0);
    resetCursorState();
    updateCursor(cursorRef);
  };

  return {
    wordObjs,
    setWordObjs,
    cursorRef,
    gameRef,
    typingState,
    setTypingState,
    reset,
    scoreboard,
    composition,
    replacedSlot,
    currentWordIndex,
    currentSyllableIndex,
  };
};

export default useTypingGame;
