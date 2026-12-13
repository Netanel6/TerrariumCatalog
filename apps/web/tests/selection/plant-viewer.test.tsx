import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PlantViewer } from '@/feature/selection/presentation/PlantViewer';
import type { SelectionLine } from '@/feature/selection/domain/selection';

const line: SelectionLine = {
  plantId: '1',
  slug: 'macodes',
  name: 'Macodes',
  unitPrice: 80,
  regularPrice: 80,
  imageUrl: 'https://img/1.jpg',
  images: ['https://img/1.jpg', 'https://img/1b.jpg'],
  description: 'עלים ירוקים וצפופים',
  quantity: 1,
};

describe('PlantViewer', () => {
  it('shows the name, description and every photo, without a price', () => {
    render(<PlantViewer line={line} onClose={vi.fn()} />);
    expect(
      screen.getByRole('heading', { name: 'Macodes' }),
    ).toBeInTheDocument();
    expect(screen.getByText('עלים ירוקים וצפופים')).toBeInTheDocument();
    expect(screen.queryByText(/₪/)).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Macodes' })).toHaveAttribute(
      'src',
      'https://img/1.jpg',
    );
    fireEvent.click(screen.getByRole('button', { name: 'התמונה הבאה' }));
    expect(screen.getByRole('img', { name: 'Macodes' })).toHaveAttribute(
      'src',
      'https://img/1b.jpg',
    );
  });

  it('hides the description when the plant has none', () => {
    render(
      <PlantViewer
        line={{ ...line, images: [], description: '' }}
        onClose={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'התמונה הבאה' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('עלים ירוקים וצפופים')).not.toBeInTheDocument();
  });
});
