import styles from "../css/page.module.css";
import { composedPhonetic, slotKind, type ReadingBuffer } from "../zhuyin/readingBuffer";

interface CompositionBarProps {
  composition: ReadingBuffer;
  replacedSlot: string | null;
  replaceSeq: number;
}

const SLOTS: { key: keyof ReadingBuffer; label: string }[] = [
  { key: 'initial', label: '聲母' },
  { key: 'medial', label: '介音' },
  { key: 'rime', label: '韻母' },
];

export default function CompositionBar({ composition, replacedSlot, replaceSeq }: CompositionBarProps) {
  const preview = composedPhonetic(composition);
  const replacedKind = replacedSlot ? slotKind(replacedSlot) : null;

  return (
    <div className={styles.composition} aria-live="polite">
      <div className={styles.composition_label}>組字</div>
      <div className={styles.composition_preview}>{preview || '·'}</div>
      <div className={styles.composition_slots}>
        {SLOTS.map((slot) => {
          const value = composition[slot.key];
          const replaced = replacedKind === slot.key;
          return (
            <div
              key={replaced ? `${slot.key}-${replaceSeq}` : slot.key}
              className={`${styles.composition_slot} ${value ? styles.composition_slot_filled : ''} ${replaced ? styles.composition_slot_replaced : ''}`}
            >
              <span className={styles.composition_slot_label}>{slot.label}</span>
              <span className={styles.composition_slot_value}>{value ?? '·'}</span>
            </div>
          );
        })}
      </div>
      <div className={styles.composition_hint}>聲調鍵或空白鍵送出 · 同槽位可直接改</div>
    </div>
  );
}
