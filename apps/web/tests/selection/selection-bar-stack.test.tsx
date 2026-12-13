import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SELECTION_STORAGE_KEY } from '@/feature/selection/domain/selection';
import { SelectionBar } from '@/feature/selection/presentation/SelectionBar';
import { SelectionProvider } from '@/feature/selection/presentation/SelectionProvider';

const many = Array.from({ length: 7 }, (_, i) => ({
  plantId: `p${i}`,
  name: `צמח ${i}`,
  unitPrice: 50,
  imageUrl: `https://img/${i}.jpg`,
  quantity: 1,
}));

function renderBar() {
  return render(
    <SelectionProvider>
      <SelectionBar />
    </SelectionProvider>,
  );
}

describe('SelectionBar stack', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.localStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(many));
  });
  afterEach(() => window.localStorage.clear());

  it('shows a thumbnail for every selected plant and no +N counter', async () => {
    renderBar();
    const thumbs = await screen.findAllByRole('button', {
      name: /הגדל את התמונה/,
    });
    expect(thumbs).toHaveLength(7);
    expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument();
  });

  it('places the cart button before the thumbnail stack in reading order', async () => {
    renderBar();
    const cart = await screen.findByRole('button', { name: /פתיחת ההזמנה/ });
    const firstThumb = screen.getByRole('button', {
      name: /הגדל את התמונה: צמח 0/,
    });
    expect(
      cart.compareDocumentPosition(firstThumb) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('opens the plant viewer on the tapped plant, with its name and no price', async () => {
    renderBar();
    fireEvent.click(
      await screen.findByRole('button', { name: /הגדל את התמונה: צמח 3/ }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'צמח 3' }),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText(/₪/)).not.toBeInTheDocument();
  });

  it('publishes the bar height for the WhatsApp button and removes it when the bar unmounts', async () => {
    const { unmount } = renderBar();
    await screen.findByRole('button', { name: /פתיחת ההזמנה/ });
    expect(
      document.documentElement.style.getPropertyValue('--bar-offset'),
    ).toBe('0px');
    unmount();
    expect(
      document.documentElement.style.getPropertyValue('--bar-offset'),
    ).toBe('');
  });
});
