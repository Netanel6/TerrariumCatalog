'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSiteContent } from '@/core/content/useSiteContent';
import { Button } from '@/core/designsystem/Button';
import { Dialog } from '@/core/designsystem/Dialog';
import { IconButton } from '@/core/designsystem/IconButton';
import { Price } from '@/core/designsystem/Price';
import { buildOrderMessage, whatsappOrderUrl } from '../domain/order-message';
import { rememberOrigin } from '@/core/navigation/return-trip';
import { markLeavingForPage } from '@/core/designsystem/useScrollLock';
import { useSelection } from './SelectionProvider';
import styles from './selection.module.css';

/** Time the sheet needs to slide out. Matches the closing animation in primitives.module.css. */
const CLOSE_MS = 220;

export function OrderSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { count } = useSelection();
  // The sheet stays mounted while it slides out, so the scroll lock and focus return wait for the animation.
  const [prevOpen, setPrevOpen] = useState(open);
  const [closing, setClosing] = useState(false);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setClosing(!open);
  }
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => setClosing(false), CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);
  const visible = open || closing;
  // Emptying the cart closes the sheet, the same way as the close button.
  useEffect(() => {
    if (open && count === 0) onClose();
  }, [open, count, onClose]);

  return (
    <Dialog
      open={visible}
      closing={closing}
      title="הצמחים שנבחרו"
      onClose={onClose}
      placement="bottom"
      blur
      leading={
        <div className={styles.sheetTop}>
          <Button variant="ghost" onClick={onClose}>
            סגירה
          </Button>
        </div>
      }
    >
      <SheetContent />
    </Dialog>
  );
}

/** Mounted only while the sheet is open, so a pending removal resets on close. */
function SheetContent() {
  const router = useRouter();
  const { lines, total, inc, dec, remove } = useSelection();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const site = useSiteContent();
  const whatsappUrl = site.status === 'ready' ? site.content.whatsappUrl : '';
  const greeting = site.status === 'ready' ? site.content.orderGreeting : '';
  const message = buildOrderMessage(greeting, lines, total);

  return (
    <div className={styles.sheet}>
      <ul className={styles.sheetList}>
        {lines.map((line) => {
          // Misc items have no detail page, so their name and row do not link.
          const pageSlug = line.plantId.startsWith('misc:') ? '' : line.slug;
          return (
            <li
              key={line.plantId}
              className={`${styles.sheetRow} ${pageSlug ? styles.sheetRowLink : ''}`}
              onClick={(event) => {
                // The whole row opens the plant page, except the controls inside it.
                if (!pageSlug) return;
                if (
                  (event.target as HTMLElement).closest(
                    'button, a, [role="group"]',
                  )
                )
                  return;
                // The cart stays as it is: the plant page hides it, and going back brings it back.
                rememberOrigin(pageSlug, 'cart');
                markLeavingForPage();
                router.push(`/catalog/${pageSlug}`);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={line.imageUrl} alt="" className={styles.rowThumb} />
              <div className={styles.rowInfo}>
                {pageSlug ? (
                  <Link
                    href={`/catalog/${pageSlug}`}
                    className={styles.sheetName}
                    onClick={() => {
                      rememberOrigin(pageSlug, 'cart');
                      markLeavingForPage();
                    }}
                  >
                    {line.name}
                  </Link>
                ) : (
                  <span className={styles.sheetName}>{line.name}</span>
                )}
                <span className={styles.perUnit}>
                  <Price price={line.regularPrice} salePrice={line.unitPrice} />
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
              <button
                type="button"
                className={styles.removeLink}
                onClick={() => setConfirmId(line.plantId)}
              >
                הסרה
              </button>
              {confirmId === line.plantId ? (
                <span className={styles.confirm}>
                  <span className={styles.confirmText}>
                    להסיר את {line.name} מההזמנה?
                  </span>
                  <span className={styles.confirmActions}>
                    <Button
                      variant="primary"
                      onClick={() => remove(line.plantId)}
                    >
                      הסר
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirmId(null)}>
                      ביטול
                    </Button>
                  </span>
                </span>
              ) : null}
            </li>
          );
        })}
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
