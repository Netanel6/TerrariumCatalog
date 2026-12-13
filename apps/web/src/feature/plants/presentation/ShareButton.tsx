'use client';

import { useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import styles from './plants.module.css';

/** Copies the absolute link and reports the result in a live region. */
export function ShareButton({ url, name }: { url: string; name: string }) {
  const [message, setMessage] = useState('');

  async function share() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('הקישור הועתק');
    } catch {
      setMessage('לא הצלחנו להעתיק את הקישור');
    }
  }

  return (
    <span className={styles.shareWrap}>
      <Button
        variant="ghost"
        className={styles.shareButton}
        onClick={share}
        aria-label={`שיתוף ${name}`}
      >
        שיתוף
      </Button>
      <span role="status" aria-live="polite" className={styles.shareStatus}>
        {message}
      </span>
    </span>
  );
}
