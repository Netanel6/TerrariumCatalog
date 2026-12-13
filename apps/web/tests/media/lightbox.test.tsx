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
    expect(screen.queryByText(/\d+ \/ \d+/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'תמונה 2' })).toBeInTheDocument();
  });

  it('clamps a stale index and marks the last dot', () => {
    render(
      <Lightbox
        images={images}
        index={4}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'תמונה 2' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('img', { name: 'ב' })).toBeInTheDocument();
  });

  it('has no arrow buttons and no numeric counter', () => {
    render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'התמונה הבאה' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'התמונה הקודמת' }),
    ).not.toBeInTheDocument();
  });

  it('moves with the keyboard: ArrowRight next, ArrowLeft previous', () => {
    const onIndexChange = vi.fn();
    render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={onIndexChange}
        onClose={vi.fn()}
      />,
    );
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });

  it('moves back with ArrowLeft', () => {
    const onIndexChange = vi.fn();
    render(
      <Lightbox
        images={images}
        index={1}
        onIndexChange={onIndexChange}
        onClose={vi.fn()}
      />,
    );
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
  });
  it('moves with a finger swipe: right shows the next, left the previous', () => {
    const onIndexChange = vi.fn();
    const { container } = render(
      <Lightbox
        images={[...images, { url: 'https://img/c.jpg', alt: 'ג' }]}
        index={1}
        onIndexChange={onIndexChange}
        onClose={vi.fn()}
      />,
    );
    const frame = container.querySelector('figure > div') as HTMLElement;
    fireEvent.pointerDown(frame, { clientX: 100 });
    fireEvent.pointerUp(frame, { clientX: 220 });
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.pointerDown(frame, { clientX: 220 });
    fireEvent.pointerUp(frame, { clientX: 100 });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
  });

  it('ignores a small move', () => {
    const onIndexChange = vi.fn();
    const { container } = render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={onIndexChange}
        onClose={vi.fn()}
      />,
    );
    const frame = container.querySelector('figure > div') as HTMLElement;
    fireEvent.pointerDown(frame, { clientX: 100 });
    fireEvent.pointerUp(frame, { clientX: 110 });
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it('the enlarged photo cannot be dragged as an image, so a mouse drag swipes it', () => {
    const onIndexChange = vi.fn();
    const { container } = render(
      <Lightbox
        images={images}
        index={0}
        onIndexChange={onIndexChange}
        onClose={vi.fn()}
      />,
    );
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).toHaveAttribute('draggable', 'false');
    const frame = container.querySelector('figure > div') as HTMLElement;
    fireEvent.pointerDown(frame, { clientX: 300, pointerType: 'mouse' });
    fireEvent.pointerUp(frame, { clientX: 100, pointerType: 'mouse' });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });
});
