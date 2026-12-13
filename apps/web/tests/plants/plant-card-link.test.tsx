import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Plant } from '@/feature/plants/domain/Plant';
import { PlantCard } from '@/feature/plants/presentation/PlantCard';

const plant = {
  id: '1',
  slug: 'macodes-petola-small',
  name: 'Macodes Petola',
  categoryIds: ['other'],
  price: 80,
  available: true,
  description: 'תיאור',
  images: [],
} as unknown as Plant;

describe('PlantCard', () => {
  beforeAll(() => {
    // The image slider reads reduced-motion; jsdom does not provide matchMedia.
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });
  it('links the plant name to its detail page', () => {
    render(
      <PlantCard
        plant={plant}
        images={[{ url: 'https://img/1.jpg', alt: 'Macodes' }]}
        shareUrl="https://example.test/catalog/macodes-petola-small"
        selected={false}
        onToggle={vi.fn()}
        onOpenImage={vi.fn()}
      />,
    );
    expect(
      screen.getByRole('link', { name: 'Macodes Petola' }),
    ).toHaveAttribute('href', '/catalog/macodes-petola-small');
  });
});
