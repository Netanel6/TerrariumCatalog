'use client';

import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import styles from './primitives.module.css';
import { useScrollLock } from './useScrollLock';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal dialog. Focus moves inside when it opens, Tab stays inside, Escape closes,
 * and focus returns to the element that had it before the dialog opened.
 */
export function Dialog({
  open,
  title,
  onClose,
  children,
  placement = 'center',
  blur = false,
  leading,
  closing = false,
  showClose = false,
  hideTitle = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** 'bottom' anchors the panel to the bottom edge, like a sheet. */
  placement?: 'center' | 'bottom';
  /** Blurs the page behind the dialog instead of only dimming it (used by the image viewer). */
  blur?: boolean;
  /** Content shown above the title, for example a close button. */
  leading?: ReactNode;
  /** Plays the exit animation. The caller keeps `open` true until it ends. */
  closing?: boolean;
  /** Puts a close button in the panel's top-end corner, on the frame and not over the content. */
  showClose?: boolean;
  /** Keeps the title for screen readers only and leaves its row empty, so the layout does not move. */
  hideTitle?: boolean;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  // Every dialog (sheet, image viewer, cart photo) locks the page behind it.
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panelRef.current)?.focus();
    return () => {
      returnFocusRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !panelRef.current) return;
    const items = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
    );
    if (items.length === 0) {
      event.preventDefault();
      panelRef.current.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className={`${styles.dialogBackdrop} ${placement === 'bottom' ? styles.backdropBottom : ''} ${blur ? styles.backdropBlur : ''} ${closing ? styles.backdropClosing : ''}`}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`${styles.dialog} ${placement === 'bottom' ? styles.dialogBottom : ''} ${closing ? styles.dialogClosing : ''}`}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {showClose ? (
          <button
            type="button"
            className={styles.dialogClose}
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
        ) : null}
        <div className={placement === 'bottom' ? styles.dialogHead : undefined}>
          {leading}
          {hideTitle ? (
            <div className={styles.titleSpacer} aria-hidden="true" />
          ) : null}
          <h2
            id={titleId}
            className={
              hideTitle
                ? styles.visuallyHidden
                : showClose
                  ? `${styles.dialogTitle} ${styles.dialogTitleBesideClose}`
                  : styles.dialogTitle
            }
          >
            {title}
          </h2>
        </div>
        {children}
      </div>
    </div>
  );
}
