import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@/core/designsystem/Dialog';
import { markLeavingForPage } from '@/core/designsystem/useScrollLock';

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
});
