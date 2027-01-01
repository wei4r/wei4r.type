import { useEffect, useState } from 'react';
import styles from '../css/mobile.module.css';

const KEYCAPS = ['ㄅ', 'ㄆ', 'ㄇ', 'ㄈ'];
const SITE_URL = 'https://type.wei4r.com';

function pageUrl(): string {
  if (typeof window === 'undefined') return SITE_URL;
  return window.location.href || SITE_URL;
}

export default function MobileNotSupported() {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyLink = async (): Promise<void> => {
    const url = pageUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const shareLink = async (): Promise<void> => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: 'wei4r.type',
        text: 'wei4r.type needs a physical keyboard. Open it on your computer.',
        url: pageUrl(),
      });
    } catch {
      // The user cancelled the share sheet.
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="mobile-title">
        <p className={styles.wordmark}>wei4r.type</p>
        <ul className={styles.keys} aria-hidden="true">
          {KEYCAPS.map((key) => (
            <li key={key} className={styles.key}>{key}</li>
          ))}
        </ul>
        <h1 id="mobile-title" className={styles.headline}>請用電腦開啟</h1>
        <p className={styles.body}>
          wei4r.type needs a physical keyboard. Open it on your computer.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={copyLink}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
          {canShare && (
            <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={shareLink}>
              Share
            </button>
          )}
        </div>
        <p className={styles.status} role="status" aria-live="polite">
          {copied ? 'Link copied' : ''}
        </p>
        <a className={styles.github} href="https://github.com/wei4r/wei4r.type">
          GitHub
        </a>
      </section>
    </div>
  );
}
