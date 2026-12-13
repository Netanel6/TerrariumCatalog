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
  const current = index === null ? undefined : images[index];
  const open = index !== null && current !== undefined;
  return (
    <Dialog open={open} title={current?.alt ?? ''} onClose={onClose}>
      {open && index !== null && current ? (
        <figure className={styles.figure}>
          {/* Full-size Storage photo; next/image would need a loader config for these URLs. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.url} alt={current.alt} className={styles.full} />
          {current.caption ? <figcaption>{current.caption}</figcaption> : null}
          {count > 1 ? (
            <div className={styles.controls}>
              <IconButton
                label="התמונה הקודמת"
                onClick={() => onIndexChange((index - 1 + count) % count)}
              >
                ›
              </IconButton>
              <span aria-live="polite">
                {index + 1} / {count}
              </span>
              <IconButton
                label="התמונה הבאה"
                onClick={() => onIndexChange((index + 1) % count)}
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
