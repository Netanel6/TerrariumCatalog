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
import { useSelection } from './SelectionProvider';
import styles from './selection.module.css';

/** Time the sheet needs to slide out. Matches the closing animation in primitives.module.css. */
const CLOSE_MS = 220;

/**
 * Set when the cart closes because a line opened its plant page. The cart must not then
 * restore the old scroll position, or it would undo the catalog's scroll to that plant.
 */
let leavingForPlant = false;

/** Lock body scroll with a fixed position: overflow hidden alone does not work on iOS Safari. */
function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      width: body.style.width,
    };
    // Pin the body to exactly where it is now, so the page (and its dividers) keep their width and place.
    const box = body.getBoundingClientRect();
    body.dataset.cartOpen = 'true';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = `${box.left}px`;
    body.style.width = `${box.width}px`;
    return () => {
      // The page sets scroll-behavior: smooth, so restoring the position would animate from the top.
      delete body.dataset.cartOpen;
      const html = document.documentElement;
      const behavior = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.width = previous.width;
      if (!leavingForPlant) window.scrollTo(0, scrollY);
      leavingForPlant = false;
      html.style.scrollBehavior = behavior;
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

  useBodyScrollLock(visible);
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
      <SheetContent onClose={onClose} />
    </Dialog>
  );
}

/** Mounted only while the sheet is open, so a pending removal resets on close. */
function SheetContent({ onClose }: { onClose: () => void }) {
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
        {lines.map((line) => (
          <li
            key={line.plantId}
            className={`${styles.sheetRow} ${line.slug ? styles.sheetRowLink : ''}`}
            onClick={(event) => {
              // The whole row opens the plant page, except the controls inside it.
              if (!line.slug) return;
              if (
                (event.target as HTMLElement).closest(
                  'button, a, [role="group"]',
                )
              )
                return;
              onClose();
              rememberOrigin(line.slug, 'cart');
              leavingForPlant = true;
              router.push(`/catalog/${line.slug}`);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={line.imageUrl} alt="" className={styles.rowThumb} />
            <div className={styles.rowInfo}>
              {line.slug ? (
                <Link
                  href={`/catalog/${line.slug}`}
                  className={styles.sheetName}
                  onClick={() => {
                    rememberOrigin(line.slug, 'cart');
                    leavingForPlant = true;
                    onClose();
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
