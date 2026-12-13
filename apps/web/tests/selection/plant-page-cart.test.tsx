import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SELECTION_STORAGE_KEY } from '@/feature/selection/domain/selection';
import { SelectionBar } from '@/feature/selection/presentation/SelectionBar';
import { SelectionProvider } from '@/feature/selection/presentation/SelectionProvider';

const path = vi.hoisted(() => ({ value: '/catalog/macodes' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => path.value,
}));
vi.mock('@/core/content/useSiteContent', () => ({
  useSiteContent: () => ({ status: 'loading' }),
}));

const saved = [
  {
    plantId: '1',
    slug: 'macodes',
    name: 'Macodes',
    unitPrice: 80,
    imageUrl: 'https://img/1.jpg',
    quantity: 1,
  },
];

function renderBar() {
  return render(
    <SelectionProvider>
      <SelectionBar />
    </SelectionProvider>,
  );
}

describe('cart on a plant page', () => {
  beforeEach(() => {
    path.value = '/catalog/macodes';
    window.localStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(saved));
  });
  afterEach(() => window.localStorage.clear());

  it('opens the cart from the bar on a plant page', async () => {
    renderBar();
    fireEvent.click(
      await screen.findByRole('button', { name: /פתיחת ההזמנה/ }),
    );
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });
});
