'use client';

import { useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import { Price } from '@/core/designsystem/Price';
import { useSelection } from './SelectionProvider';
import { OrderSheet } from './OrderSheet';
import styles from './selection.module.css';

const MAX_THUMBS = 4;

/** Bottom bar, shown only when something is selected. */
export function SelectionBar() {
  const { lines, count, total } = useSelection();
  const [open, setOpen] = useState(false);
  if (count === 0) return null;

  const thumbs = lines.slice(0, MAX_THUMBS);
  const extra = lines.length - thumbs.length;

  return (
    <>
      <div className={styles.bar} role="region" aria-label="ההזמנה שלך">
        <div className={styles.thumbs} aria-hidden="true">
          {thumbs.map((line) => (
            // Small 40px Storage thumbnails; next/image would need a loader config for them.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={line.plantId}
              src={line.imageUrl}
              alt=""
              className={styles.thumb}
            />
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
    </>
  );
}
