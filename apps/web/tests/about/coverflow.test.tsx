import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { Coverflow } from '@/feature/about/presentation/Coverflow';

const photos = [
  { url: 'https://example.invalid/1.jpg', alt: 'תמונה אחת' },
  { url: 'https://example.invalid/2.jpg', alt: 'תמונה שתיים' },
  { url: 'https://example.invalid/3.jpg', alt: 'תמונה שלוש' },
];

describe('Coverflow', () => {
  beforeAll(() => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });

  it('opens the front photo enlarged', async () => {
    render(<Coverflow photos={photos} />);
    const front = document.querySelector('[data-pos="c0"]') as HTMLElement;
    fireEvent.click(front);
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('img', { name: 'תמונה אחת' }),
    ).toBeInTheDocument();
  });

  it('keeps every card except the front one out of reach', () => {
    render(<Coverflow photos={photos} />);
    for (const pos of ['c1', 'cm1', 'c2', 'cm2']) {
      const card = document.querySelector(`[data-pos="${pos}"]`) as HTMLElement;
      expect(card).toHaveAttribute('aria-hidden', 'true');
      expect(card).toHaveAttribute('tabindex', '-1');
    }
  });
  it('turns the ring with a finger or mouse swipe, and the front card changes', () => {
    const { container } = render(<Coverflow photos={photos} />);
    const ring = container.querySelector('[class*="gal"]') as HTMLElement;
    const front = () =>
      document.querySelector('[data-pos="c0"]')?.getAttribute('aria-label');
    const before = front();
    fireEvent.pointerDown(ring, { clientX: 100, pointerId: 1 });
    fireEvent.pointerUp(ring, { clientX: 200, pointerId: 1 });
    expect(front()).not.toBe(before);
  });

  it('ignores a small move', () => {
    const { container } = render(<Coverflow photos={photos} />);
    const ring = container.querySelector('[class*="gal"]') as HTMLElement;
    const before = document
      .querySelector('[data-pos="c0"]')
      ?.getAttribute('aria-label');
    fireEvent.pointerDown(ring, { clientX: 100, pointerId: 1 });
    fireEvent.pointerUp(ring, { clientX: 110, pointerId: 1 });
    expect(
      document.querySelector('[data-pos="c0"]')?.getAttribute('aria-label'),
    ).toBe(before);
  });

  it('turns the ring with the arrow keys from the focused card', () => {
    const { container } = render(<Coverflow photos={photos} />);
    const ring = container.querySelector('[class*="gal"]') as HTMLElement;
    const before = document
      .querySelector('[data-pos="c0"]')
      ?.getAttribute('aria-label');
    fireEvent.keyDown(ring, { key: 'ArrowLeft' });
    expect(
      document.querySelector('[data-pos="c0"]')?.getAttribute('aria-label'),
    ).not.toBe(before);
  });
});
