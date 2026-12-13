'use client';

/**
 * Scrolls to the very top of the page, past the header's vines and logo.
 * A plain #main link would stop below them, because the page reserves room for the sticky menu.
 */
export function BackToTop() {
  return (
    <a
      href="#"
      onClick={(event) => {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    >
      חזרה למעלה ↑
    </a>
  );
}
