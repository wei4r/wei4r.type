import { WordObj, getRandomWords } from './utils';
import { gradeSyllable, splitPronunciation, type SyllableSpan } from './zhuyin/readingBuffer';
import { evaluateWordCorrect } from './gameSession';

interface CursorState {
    lastTop: number;
    initialized: boolean;
}

const cursorState: CursorState = {
    lastTop: 0,
    initialized: false
};

export function updateCursor(cursorRef: React.MutableRefObject<HTMLDivElement | null>): boolean {
    const currentLetter = document.querySelector('.current');
    
    if (currentLetter && cursorRef.current) {
        const { left, top } = currentLetter.getBoundingClientRect();
        cursorRef.current.style.left = `${left}px`;
        cursorRef.current.style.top = `${top + 6}px`;
        
        if (top > cursorState.lastTop) {
            cursorState.lastTop = top;
            if (!cursorState.initialized) {
                cursorState.initialized = true;
            } else {
                return true;
            }
        }
    }
    
    return false;
};

/**
 * Reset cursor state - call when word objects change significantly
 */
export const resetCursorState = (): void => {
    cursorState.lastTop = 0;
    cursorState.initialized = false;
};

export const updateWordCorrect = (currentWordObj: WordObj): WordObj => {
    return {
        ...currentWordObj,
        isCorrect: evaluateWordCorrect(currentWordObj),
    };
}

export const syllableSpansFor = (wordObj: WordObj): SyllableSpan[] => {
    return splitPronunciation(wordObj.pronunciation || wordObj.letterArr.map((letter) => letter.letter).join(''));
};

export const setCurrentLetter = (wordObj: WordObj, index: number): WordObj => {
    return {
        ...wordObj,
        letterArr: wordObj.letterArr.map((letter, letterIndex) => ({
            ...letter,
            current: letterIndex === index,
        })),
    };
};

export const applyCommittedSyllable = (wordObj: WordObj, syllableIndex: number, committed: string): WordObj => {
    const spans = syllableSpansFor(wordObj);
    const span = spans[syllableIndex];
    if (!span) return wordObj;
    const grades = gradeSyllable(span.reading, committed);
    const letterArr = wordObj.letterArr.map((letter, index) => {
        if (index < span.start || index > span.end) return { ...letter, current: false };
        return {
            ...letter,
            isCorrect: grades[index - span.start] ?? false,
            current: false,
        };
    });
    return updateWordCorrect({ ...wordObj, letterArr });
};

export const clearCommittedSyllable = (wordObj: WordObj, syllableIndex: number): WordObj => {
    const spans = syllableSpansFor(wordObj);
    const span = spans[syllableIndex];
    if (!span) return wordObj;
    const letterArr = wordObj.letterArr.map((letter, index) => {
        if (index < span.start || index > span.end) return { ...letter, current: false };
        return {
            ...letter,
            isCorrect: null,
            current: index === span.start,
        };
    });
    return updateWordCorrect({ ...wordObj, letterArr });
};

export const initializeGame = (setWordObjs: React.Dispatch<React.SetStateAction<WordObj[]>>, gameRef: React.RefObject<HTMLDivElement>): void => {
    const randomWords = getRandomWords(25);
    randomWords[0].letterArr[0].current = true;
    setWordObjs(randomWords);
    if (gameRef.current) gameRef.current.focus();
};
