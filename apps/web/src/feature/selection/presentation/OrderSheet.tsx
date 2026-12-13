'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import { Dialog } from '@/core/designsystem/Dialog';
import { IconButton } from '@/core/designsystem/IconButton';
import { Price } from '@/core/designsystem/Price';
import { shop } from '@/core/config/shop';
import { buildOrderMessage, whatsappOrderUrl } from '../domain/order-message';
import { useSelection } from './SelectionProvider';
import styles from './selection.module.css';

/** Lock body scroll with a fixed position: overflow hidden alone does not work on iOS Safari. */
function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    };
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    return () => {
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      window.scrollTo(0, scrollY);
    };
  }, [locked]);
}

export function OrderSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useBodyScrollLock(open);
  return (
    <Dialog open={open} title="ההזמנה שלך" onClose={onClose} placement="bottom">
      <SheetContent />
    </Dialog>
  );
}

/** Mounted only while the dialog is open, so the pending removal resets on close. */
function SheetContent() {
  const { lines, total, inc, dec, remove } = useSelection();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const message = buildOrderMessage(lines, total);

  return (
    <div className={styles.sheet}>
      <h2 className={styles.sheetTitle}>ההזמנה שלך</h2>
      <ul className={styles.sheetList}>
        {lines.map((line) => (
          <li key={line.plantId} className={styles.sheetRow}>
            <span className={styles.sheetName}>{line.name}</span>
            <span
              className={styles.qty}
              role="group"
              aria-label={`כמות של ${line.name}`}
            >
              <IconButton
                label={`הפחת אחד מ-${line.name}`}
                onClick={() => {
                  if (line.quantity > 1) dec(line.plantId);
                  else setConfirmId(line.plantId);
                }}
              >
                −
              </IconButton>
              <span aria-live="polite">{line.quantity}</span>
              <IconButton
                label={`הוסף אחד ל-${line.name}`}
                onClick={() => inc(line.plantId)}
              >
                +
              </IconButton>
            </span>
            <Price price={line.unitPrice * line.quantity} />
            {confirmId === line.plantId ? (
              <span className={styles.confirm}>
                להסיר את {line.name} מההזמנה?{' '}
                <Button variant="primary" onClick={() => remove(line.plantId)}>
                  הסר
                </Button>{' '}
                <Button variant="ghost" onClick={() => setConfirmId(null)}>
                  ביטול
                </Button>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <p className={styles.sheetTotal}>
        סה״כ <Price price={total} />
      </p>
      {lines.length > 0 ? (
        <a
          className={styles.whatsappLink}
          href={whatsappOrderUrl(shop.whatsappNumber, message)}
          target="_blank"
          rel="noopener noreferrer"
        >
          שליחת ההזמנה בוואטסאפ
        </a>
      ) : null}
    </div>
  );
}
