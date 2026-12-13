import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@/core/designsystem/Dialog';
import {
  markLeavingForPage,
  scrollElementToCenter,
} from '@/core/designsystem/useScrollLock';

function Harness({ open }: { open: boolean }) {
  return (
    <Dialog open={open} title="בדיקה" onClose={vi.fn()}>
      <p>תוכן</p>
    </Dialog>
  );
}

describe('dialog scroll lock', () => {
  it('fixes the page behind an open dialog and restores the place on close', () => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    Object.defineProperty(window, 'scrollY', {
      value: 420,
      configurable: true,
    });
    const { rerender } = render(<Harness open={false} />);
    expect(document.body.style.position).toBe('');

    rerender(<Harness open />);
    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.top).toBe('-420px');
    expect(document.body.dataset.cartOpen).toBe('true');

    rerender(<Harness open={false} />);
    expect(document.body.style.position).toBe('');
    expect(document.body.dataset.cartOpen).toBeUndefined();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 420);
  });

  it('does not restore the old place when leaving for another page', () => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    const { rerender } = render(<Harness open={false} />);
    rerender(<Harness open />);
    markLeavingForPage();
    rerender(<Harness open={false} />);
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('a card scroll made while the cart holds the page lands where the page closes', () => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    Object.defineProperty(window, 'innerHeight', {
      value: 800,
      configurable: true,
    });
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    const { rerender } = render(<Harness open={false} />);
    // The cart opens on the catalog before the card is brought back: the lock saves 0.
    rerender(<Harness open />);
    // The card sits at y=1200 on the page, 100px tall. Centre it: 1200 - (800 - 100) / 2 = 850.
    const card = document.createElement('li');
    card.getBoundingClientRect = () => ({ top: 1200, height: 100 }) as DOMRect;
    document.body.appendChild(card);
    // Fixed body at top 0: the card is at viewport 1200 - 0.
    scrollElementToCenter(card);
    expect(document.body.style.top).toBe('-850px');
    rerender(<Harness open={false} />);
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 850);
    card.remove();
  });
});
