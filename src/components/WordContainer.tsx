import "../css/globals.css";
import styles from "../css/page.module.css";
import WordBox from "./WordBox";
import CompositionBar from "./CompositionBar";
import { WordObj } from '../utils';
import { type ReadingBuffer } from '../zhuyin/readingBuffer';

interface WordContainerProps {
  wordObjs: WordObj[];
  gameRef: React.RefObject<HTMLDivElement>;
  cursorRef: React.RefObject<HTMLDivElement>;
  composition: ReadingBuffer;
  replacedSlot: string | null;
  replaceSeq: number;
  currentWordIndex: number;
  currentSyllableIndex: number;
}

const WordContainer = ({
  wordObjs,
  gameRef,
  cursorRef,
  composition,
  replacedSlot,
  replaceSeq,
  currentWordIndex,
  currentSyllableIndex,
}: WordContainerProps) => {
  return (
    <div className={styles.game} ref={gameRef} tabIndex={0}>
      <div className={styles.words}>
        {wordObjs.map((wordObj, index) => (
          <WordBox
            wordObj={wordObj}
            key={index}
            activeSyllableIndex={index === currentWordIndex ? currentSyllableIndex : null}
          />
        ))}
      </div>
      <div ref={cursorRef} className={styles.cursor}></div>
      {wordObjs.length > 0 && (
        <CompositionBar composition={composition} replacedSlot={replacedSlot} replaceSeq={replaceSeq} />
      )}
      {wordObjs.length > 0 && <div className={styles.focus_error}>Click here to focus</div>}
    </div>
  );
};

export default WordContainer;
