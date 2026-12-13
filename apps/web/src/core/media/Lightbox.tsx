'use client';

import { useEffect, useRef } from 'react';
import { Dialog } from '@/core/designsystem/Dialog';
import styles from './media.module.css';

export type LightboxImage = Readonly<{
  url: string;
  alt: string;
  caption?: string;
  /** Free-text label of this photo, shown at the bottom centre of the frame. */
  label?: string;
}>;

const SWIPE_PX = 40;

/**
 * Full-size image viewer with previous and next. Escape closes it and focus returns
 * to the element that opened it (Dialog handles both).
 */
export function Lightbox({
  images,
  index,
  onIndexChange,
  onClose,
}: {
  images: readonly LightboxImage[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const count = images.length;
  // Finger swipe on the photo, as an alternative to the arrows. A swipe to the left shows the next photo.
  const swipeStart = useRef<number | null>(null);
  // A stale index (for example after an item was removed) must not show "5 / 2".
  const safeIndex =
    index === null || count === 0
      ? null
      : Math.min(Math.max(index, 0), count - 1);
  const current = safeIndex === null ? undefined : images[safeIndex];
  const open = safeIndex !== null && current !== undefined;
  // Keyboard: the right arrow shows the next photo, the left arrow the previous, as a swipe to the right does.
  useEffect(() => {
    if (safeIndex === null || count < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') onIndexChange((safeIndex + 1) % count);
      if (event.key === 'ArrowLeft')
        onIndexChange((safeIndex - 1 + count) % count);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIndex, count, onIndexChange]);
  return (
    <Dialog
      open={open}
      // A photo with no name (the About carousel) shows no title; the title stays for screen readers.
      title={current?.alt || 'תמונה מוגדלת'}
      hideTitle={!current?.alt}
      onClose={onClose}
      blur
      showClose
    >
      {open && safeIndex !== null && current ? (
        <figure className={styles.figure}>
          <div
            className={styles.frame}
            onPointerDown={(event) => {
              swipeStart.current = event.clientX;
            }}
            onPointerUp={(event) => {
              if (swipeStart.current === null || count < 2) return;
              const dx = event.clientX - swipeStart.current;
              swipeStart.current = null;
              if (Math.abs(dx) > SWIPE_PX) {
                onIndexChange(
                  dx > 0
                    ? (safeIndex + 1) % count
                    : (safeIndex - 1 + count) % count,
                );
              }
            }}
          >
            {/* Full-size Storage photo; next/image would need a loader config for these URLs. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.url}
              alt={current.alt || 'תמונה'}
              className={styles.full}
              draggable={false}
            />
            {current.label ? (
              <div
                className={`${styles.labelRow} ${count > 1 ? styles.labelAboveDots : ''}`}
                key={safeIndex}
              >
                <span className={styles.label}>{current.label}</span>
              </div>
            ) : null}
            {count > 1 ? (
              <div
                className={styles.dots}
                role="group"
                aria-label="בחירת תמונה"
              >
                {images.map((image, i) => (
                  <button
                    key={image.url}
                    type="button"
                    className={`${styles.dot} ${i === safeIndex ? styles.dotOn : ''}`}
                    aria-label={`תמונה ${i + 1}`}
                    aria-current={i === safeIndex ? 'true' : undefined}
                    onClick={() => onIndexChange(i)}
                  />
                ))}
              </div>
            ) : null}
          </div>
          {current.caption ? <figcaption>{current.caption}</figcaption> : null}
        </figure>
      ) : null}
    </Dialog>
  );
}
