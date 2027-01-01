import React from 'react';
import "../css/globals.css";
import styles from "../css/page.module.css";
import { LetterObj } from '../utils';

interface LetterProps {
  letterObj: LetterObj;
  composing?: boolean;
}

const Letter: React.FC<LetterProps> = ({ letterObj, composing = false }) => {
  const { letter, isCorrect, current } = letterObj;
  return (
    <span className={`${styles.letter} 
                      ${isCorrect === null ? '' : isCorrect ? styles.correct : styles.incorrect}
                      ${current === true ? 'current' : ''}
                      ${composing ? styles.composing : ''}
                      `}>
      {letter}
    </span>
  );
};

export default Letter;
