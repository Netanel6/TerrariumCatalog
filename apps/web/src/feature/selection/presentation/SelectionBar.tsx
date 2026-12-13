'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { clearReopenCart, hasReopenCart } from '@/core/navigation/return-trip';
import { useSiteContent } from '@/core/content/useSiteContent';
import { buildOrderMessage, whatsappOrderUrl } from '../domain/order-message';
import { useSelection } from './SelectionProvider';
import { OrderSheet } from './OrderSheet';
import { PlantViewer } from './PlantViewer';
import styles from './selection.module.css';

/** Bottom bar, shown only when something is selected. Matches the mockup's order bar. */
export function SelectionBar() {
  const { lines, count, total } = useSelection();
  const site = useSiteContent();
  const whatsappUrl = site.status === 'ready' ? site.content.whatsappUrl : '';
  const greeting = site.status === 'ready' ? site.content.orderGreeting : '';
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [barEl, setBarEl] = useState<HTMLDivElement | null>(null);
  const pathname = usePathname();
  // Back from a plant opened from the cart: the catalog reopens the cart once per visit.
  const [seenPath, setSeenPath] = useState<string | null>(null);
  // The cart was open when a line opened its plant page. It waits there, hidden, and comes back on the catalog.
  const [resumeCart, setResumeCart] = useState(false);
  // True while the cart waits hidden on a plant page; a tap on the bar's cart button shows it there.
  const [hiddenOnPlant, setHiddenOnPlant] = useState(false);
  const onPlantPage = (pathname ?? '').startsWith('/catalog/');
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    if (onPlantPage) {
      if (open) {
        setResumeCart(true);
        setHiddenOnPlant(true);
      }
    } else if (pathname === '/catalog') {
      if (resumeCart || hasReopenCart()) setOpen(true);
      setResumeCart(false);
      setHiddenOnPlant(false);
    } else {
      // Any other page closes the cart, so it never comes back uninvited.
      setOpen(false);
      setResumeCart(false);
      setHiddenOnPlant(false);
    }
  }
  useEffect(() => {
    if (pathname === '/catalog') clearReopenCart();
  }, [pathname]);

  // Publishes the bar's height so the WhatsApp button can sit above it. Removed when the bar goes.
  useEffect(() => {
    if (!barEl) return;
    const root = document.documentElement;
    const apply = () =>
      root.style.setProperty('--bar-offset', `${barEl.offsetHeight}px`);
    apply();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply);
    observer?.observe(barEl);
    return () => {
      observer?.disconnect();
      root.style.removeProperty('--bar-offset');
    };
  }, [barEl]);
  // Hidden when empty, but kept mounted while the sheet is open so it can close smoothly.
  const showBar = count > 0;

  // Every selected plant gets a thumbnail. The overlap grows with the count so the stack stays inside the bar.
  const overlap =
    lines.length <= 2
      ? 8
      : lines.length <= 4
        ? 14
        : lines.length <= 6
          ? 18
          : 24;
  const stackStyle = { '--overlap': `${overlap}px` } as CSSProperties;
  const viewingLine = lines.find((line) => line.plantId === viewing) ?? null;
  const message = buildOrderMessage(greeting, lines, total);

  return (
    <>
      {showBar ? (
        <div
          ref={setBarEl}
          className={styles.bar}
          role="region"
          aria-label="ההזמנה שלך"
        >
          <div className={styles.selGroup}>
            <button
              type="button"
              className={styles.cart}
              aria-label={`פתיחת ההזמנה: ${count} ${count === 1 ? 'פריט' : 'פריטים'}`}
              onClick={() => {
                // The enlarged photo sits over the bar; close it first so the cart can open.
                setViewing(null);
                setHiddenOnPlant(false);
                setOpen(true);
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                aria-hidden="true"
                focusable="false"
                className={styles.cartIcon}
              >
                <path
                  d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L20 8H7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="19.5" r="1.3" fill="currentColor" />
                <circle cx="17" cy="19.5" r="1.3" fill="currentColor" />
              </svg>
              <span className={styles.badge} aria-hidden="true">
                {count}
              </span>
            </button>
            <div className={styles.thumbs} style={stackStyle}>
              {lines.map((line) => (
                <button
                  key={line.plantId}
                  type="button"
                  className={styles.thumbButton}
                  aria-label={`הגדל את התמונה: ${line.name}`}
                  onClick={() => setViewing(line.plantId)}
                >
                  {/* Small 40px Storage thumbnails; next/image would need a loader config. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={line.imageUrl} alt="" className={styles.thumb} />
                </button>
              ))}
            </div>
          </div>
          {whatsappUrl ? (
            <a
              className={styles.cta}
              href={whatsappOrderUrl(whatsappUrl, message)}
              target="_blank"
              rel="noopener noreferrer"
            >
              הזמנה בוואטסאפ
            </a>
          ) : null}
        </div>
      ) : null}
      {/* Not mounted while it waits hidden on a plant page, so it cannot sit over the plant. */}
      {!onPlantPage || (open && !hiddenOnPlant) ? (
        <OrderSheet open={open} onClose={() => setOpen(false)} />
      ) : null}
      <PlantViewer line={viewingLine} onClose={() => setViewing(null)} />
    </>
  );
}
