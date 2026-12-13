'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSiteContent } from '@/core/content/useSiteContent';
import { Button } from '@/core/designsystem/Button';
import { Dialog } from '@/core/designsystem/Dialog';
import { IconButton } from '@/core/designsystem/IconButton';
import { Price } from '@/core/designsystem/Price';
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
    <Dialog
      open={open}
      title="הצמחים שנבחרו"
      onClose={onClose}
      placement="bottom"
      blur
    >
      <SheetContent onClose={onClose} />
    </Dialog>
  );
}

/** Mounted only while the sheet is open, so a pending removal resets on close. */
function SheetContent({ onClose }: { onClose: () => void }) {
  const { lines, total, inc, dec, remove } = useSelection();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const site = useSiteContent();
  const whatsappUrl = site.status === 'ready' ? site.content.whatsappUrl : '';
  const greeting = site.status === 'ready' ? site.content.orderGreeting : '';
  const message = buildOrderMessage(greeting, lines, total);

  return (
    <div className={styles.sheet}>
      <div className={styles.sheetTop}>
        <Button variant="ghost" onClick={onClose}>
          סגירה
        </Button>
      </div>
      <ul className={styles.sheetList}>
        {lines.map((line) => (
          <li key={line.plantId} className={styles.sheetRow}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={line.imageUrl} alt="" className={styles.rowThumb} />
            <div className={styles.rowInfo}>
              {line.slug ? (
                <Link
                  href={`/catalog/${line.slug}`}
                  className={styles.sheetName}
                  onClick={onClose}
                >
                  {line.name}
                </Link>
              ) : (
                <span className={styles.sheetName}>{line.name}</span>
              )}
              <span className={styles.perUnit}>
                <Price price={line.regularPrice} salePrice={line.unitPrice} />{' '}
                ליחידה
              </span>
            </div>
            <div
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
            </div>
            <span className={styles.rowSum}>
              <Price
                price={line.regularPrice * line.quantity}
                salePrice={line.unitPrice * line.quantity}
              />
            </span>
            <button
              type="button"
              className={styles.removeLink}
              onClick={() => setConfirmId(line.plantId)}
            >
              הסרה
            </button>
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
      <p className={styles.totalRow}>
        סה״כ לתשלום: <Price price={total} />
      </p>
      {lines.length > 0 && whatsappUrl ? (
        <div className={styles.ctaRow}>
          <a
            className={styles.whatsappLink}
            href={whatsappOrderUrl(whatsappUrl, message)}
            target="_blank"
            rel="noopener noreferrer"
          >
            הזמנה בוואטסאפ
          </a>
        </div>
      ) : null}
    </div>
  );
}
