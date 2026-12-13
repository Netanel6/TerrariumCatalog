import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Lightbox } from '@/core/media/Lightbox';

const images = [
  { url: 'https://img/a.jpg', alt: 'א' },
  { url: 'https://img/b.jpg', alt: 'ב' },
];

describe('Lightbox', () => {
  it('closes from the corner button', () => {
    const onClose = vi.fn();
    render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={vi.fn()}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'סגירה' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the counter as current of total', () => {
    render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
  });

  it('clamps a stale index instead of showing 5 / 2', () => {
    render(
      <Lightbox
        images={images}
        index={4}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'ב' })).toBeInTheDocument();
  });

  it('puts previous first (right in RTL) and next second (left)', () => {
    render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const prev = screen.getByRole('button', { name: 'התמונה הקודמת' });
    const next = screen.getByRole('button', { name: 'התמונה הבאה' });
    expect(
      prev.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(prev.textContent).toBe('›');
    expect(next.textContent).toBe('‹');
  });

  it('moves to the next image from the next button', () => {
    const onIndexChange = vi.fn();
    render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={onIndexChange}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'התמונה הבאה' }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });
});
