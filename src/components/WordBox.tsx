import Letter from './Letter';
import "../css/globals.css";
import styles from "../css/page.module.css";
import { WordObj } from '@/utils';
import { syllableSpansFor } from '../logic';

interface WordProps {
  wordObj: WordObj;
  activeSyllableIndex?: number | null;
}
const WordBox: React.FC<WordProps> = ({ wordObj, activeSyllableIndex = null }) => {
  const { letterArr, isCorrect } = wordObj;
  const activeSpan = activeSyllableIndex !== null
    ? syllableSpansFor(wordObj)[activeSyllableIndex]
    : undefined;

  return (
    <div className={styles.word_box} data-word-box="">
      <div className={`${styles.chinese} ${isCorrect === null ? '' : isCorrect ? styles.correct : styles.incorrect}`}>
        {wordObj.word}
      </div>
      <div className={styles.zh}>
        {letterArr.map((letterObj, index) => (
          <Letter
            key={index}
            letterObj={letterObj}
            composing={Boolean(activeSpan && index >= activeSpan.start && index <= activeSpan.end)}
          />
        ))}
      </div>
    </div>
  );
};

export default WordBox;
