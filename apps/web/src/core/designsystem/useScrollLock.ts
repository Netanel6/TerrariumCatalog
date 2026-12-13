import { useEffect } from 'react';

/**
 * Set when a dialog closes because the visitor is going to another page. The page must not then
 * restore the old scroll position, or it would undo the scroll on the page being opened.
 */
let leavingForPage = false;

/** Call just before navigating away from a dialog, so the scroll is not put back. */
export function markLeavingForPage(): void {
  leavingForPage = true;
}

/**
 * Locks the page behind an open dialog and puts the scroll back on close, without losing its place.
 * Uses a fixed body: overflow hidden alone does not stop scrolling on iOS Safari.
 */
export function useScrollLock(locked: boolean): void {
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
      if (!leavingForPage) window.scrollTo(0, scrollY);
      leavingForPage = false;
      html.style.scrollBehavior = behavior;
    };
  }, [locked]);
}
