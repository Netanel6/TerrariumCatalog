'use client';

import { Dialog } from '@/core/designsystem/Dialog';
import { IconButton } from '@/core/designsystem/IconButton';
import styles from './media.module.css';

export type LightboxImage = Readonly<{
  url: string;
  alt: string;
  caption?: string;
}>;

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
  // A stale index (for example after an item was removed) must not show "5 / 2".
  const safeIndex =
    index === null || count === 0
      ? null
      : Math.min(Math.max(index, 0), count - 1);
  const current = safeIndex === null ? undefined : images[safeIndex];
  const open = safeIndex !== null && current !== undefined;
  return (
    <Dialog open={open} title={current?.alt ?? ''} onClose={onClose} blur>
      {open && safeIndex !== null && current ? (
        <figure className={styles.figure}>
          <button
            type="button"
            className={styles.close}
            aria-label="סגירה"
            onClick={onClose}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M6 6l12 12M18 6L6 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </button>
          {/* Full-size Storage photo; next/image would need a loader config for these URLs. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.url} alt={current.alt} className={styles.full} />
          {current.caption ? <figcaption>{current.caption}</figcaption> : null}
          {count > 1 ? (
            <div className={styles.controls}>
              <IconButton
                label="התמונה הקודמת"
                onClick={() => onIndexChange((safeIndex - 1 + count) % count)}
              >
                ›
              </IconButton>
              <span aria-live="polite" dir="ltr">
                {safeIndex + 1} / {count}
              </span>
              <IconButton
                label="התמונה הבאה"
                onClick={() => onIndexChange((safeIndex + 1) % count)}
              >
                ‹
              </IconButton>
            </div>
          ) : null}
        </figure>
      ) : null}
    </Dialog>
  );
}
