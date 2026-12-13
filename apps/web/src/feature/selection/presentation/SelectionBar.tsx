'use client';

import { useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import { Price } from '@/core/designsystem/Price';
import { Lightbox } from '@/core/media/Lightbox';
import { useSelection } from './SelectionProvider';
import { OrderSheet } from './OrderSheet';
import styles from './selection.module.css';

const MAX_THUMBS = 4;

/** Bottom bar, shown only when something is selected. */
export function SelectionBar() {
  const { lines, count, total } = useSelection();
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  if (count === 0) return null;

  const thumbs = lines.slice(0, MAX_THUMBS);
  const extra = lines.length - thumbs.length;
  const viewerImages = lines.map((line) => ({
    url: line.imageUrl,
    alt: line.name,
  }));

  return (
    <>
      <div className={styles.bar} role="region" aria-label="ההזמנה שלך">
        <div className={styles.thumbs}>
          {thumbs.map((line, index) => (
            <button
              key={line.plantId}
              type="button"
              className={styles.thumbButton}
              aria-label={`הגדל את התמונה: ${line.name}`}
              onClick={() => setViewing(index)}
            >
              {/* Small 40px Storage thumbnails; next/image would need a loader config. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={line.imageUrl} alt="" className={styles.thumb} />
            </button>
          ))}
          {extra > 0 ? <span className={styles.more}>+{extra}</span> : null}
        </div>
        <p className={styles.barText}>
          {count} {count === 1 ? 'פריט' : 'פריטים'} · <Price price={total} />
        </p>
        <Button variant="primary" onClick={() => setOpen(true)}>
          להזמנה
        </Button>
      </div>
      <OrderSheet open={open} onClose={() => setOpen(false)} />
      <Lightbox
        images={viewerImages}
        index={viewing}
        onIndexChange={setViewing}
        onClose={() => setViewing(null)}
      />
    </>
  );
}
