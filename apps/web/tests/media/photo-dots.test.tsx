import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PhotoDots } from '@/core/media/PhotoDots';

describe('PhotoDots', () => {
  it('shows one dot per photo and marks the one on show', () => {
    render(<PhotoDots count={3} index={1} onSelect={vi.fn()} />);
    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'תמונה 2' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('shows nothing for a single photo', () => {
    render(<PhotoDots count={1} index={0} onSelect={vi.fn()} />);
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('selects the tapped dot', () => {
    const onSelect = vi.fn();
    render(<PhotoDots count={3} index={0} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: 'תמונה 3' }));
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
