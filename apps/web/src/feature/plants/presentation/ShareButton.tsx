'use client';

import { useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import styles from './plants.module.css';

/**
 * Opens the native share sheet when the device has one (WhatsApp, media, etc.).
 * Falls back to copying the link. Cancelling the share sheet is not an error.
 */
export function ShareButton({ url, name }: { url: string; name: string }) {
  const [message, setMessage] = useState('');

  async function share() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: name, text: name, url });
        setMessage('');
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        // Any other failure falls through to copying the link.
      }
    }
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
