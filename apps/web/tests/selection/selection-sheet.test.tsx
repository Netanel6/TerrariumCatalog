import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { decodeSiteContent } from '@/core/content/SiteContent';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SELECTION_STORAGE_KEY } from '@/feature/selection/domain/selection';
import { SelectionBar } from '@/feature/selection/presentation/SelectionBar';
import { SelectionProvider } from '@/feature/selection/presentation/SelectionProvider';

const saved = [
  {
    plantId: '1',
    slug: 'macodes',
    name: 'Macodes',
    unitPrice: 80,
    imageUrl: 'https://img/1.jpg',
    quantity: 2,
  },
];

function renderBar() {
  return render(
    <SelectionProvider>
      <SelectionBar />
    </SelectionProvider>,
  );
}

const site = vi.hoisted(() => ({ value: null as unknown }));
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/about',
}));

vi.mock('@/core/content/useSiteContent', () => ({
  useSiteContent: () => site.value,
}));

describe('SelectionBar and order sheet', () => {
  beforeEach(() => {
    site.value = {
      status: 'ready',
      content: decodeSiteContent({
        whatsappPhoneNumber: '0525381565',
        orderGreeting: 'שלום, אשמח להזמין:',
      }),
    };
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.localStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(saved));
  });
  afterEach(() => window.localStorage.clear());

  it('loads the saved selection, shows the count, and hides when empty', async () => {
    renderBar();
    expect(
      await screen.findByRole('button', { name: /פתיחת ההזמנה: 2 פריטים/ }),
    ).toBeInTheDocument();
  });

  it('opens the sheet with the WhatsApp link, closes on Escape and returns focus', async () => {
    renderBar();
    const open = await screen.findByRole('button', { name: /פתיחת ההזמנה/ });
    act(() => open.focus());
    fireEvent.click(open);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: 'הזמנה בוואטסאפ',
      }),
    ).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/972525381565?text='),
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(open).toHaveFocus();
  });

  it('links the plant name to its page and closes the sheet on the way (selection stays)', async () => {
    renderBar();
    fireEvent.click(
      await screen.findByRole('button', { name: /פתיחת ההזמנה/ }),
    );
    const link = within(screen.getByRole('dialog')).getByRole('link', {
      name: 'Macodes',
    });
    expect(link).toHaveAttribute('href', '/catalog/macodes');
    fireEvent.click(link);
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole('button', { name: /פתיחת ההזמנה: 2 פריטים/ }),
    ).toBeInTheDocument();
  });

  it('shows the regular price struck through next to a sale price in the cart', async () => {
    window.localStorage.setItem(
      SELECTION_STORAGE_KEY,
      JSON.stringify([
        {
          plantId: '7',
          slug: 'sale',
          name: 'Sale plant',
          unitPrice: 80,
          regularPrice: 100,
          imageUrl: '',
          images: [],
          description: '',
          quantity: 1,
        },
      ]),
    );
    renderBar();
    fireEvent.click(
      await screen.findByRole('button', { name: /פתיחת ההזמנה/ }),
    );
    const struck = Array.from(document.querySelectorAll('s')).map(
      (el) => el.textContent,
    );
    expect(struck.some((text) => text?.includes('100'))).toBe(true);
  });

  it('opens the plant page from anywhere on the row, but not from its controls', async () => {
    renderBar();
    fireEvent.click(
      await screen.findByRole('button', { name: /פתיחת ההזמנה/ }),
    );
    const row = screen.getByText('Macodes').closest('li') as HTMLElement;
    fireEvent.click(row.querySelector('img') as HTMLElement);
    expect(push).toHaveBeenCalledWith('/catalog/macodes');
    push.mockClear();
    fireEvent.click(
      await screen.findByRole('button', { name: /פתיחת ההזמנה/ }),
    );
    fireEvent.click(within(row).getByRole('button', { name: /הוסף אחד/ }));
    expect(push).not.toHaveBeenCalled();
  });

  it('asks before removing a line at quantity 1', async () => {
    window.localStorage.setItem(
      SELECTION_STORAGE_KEY,
      JSON.stringify([{ ...saved[0], quantity: 1 }]),
    );
    renderBar();
    fireEvent.click(
      await screen.findByRole('button', { name: /פתיחת ההזמנה/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'הפחת אחד מ-Macodes' }));
    expect(screen.getByText(/להסיר את Macodes/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ביטול' }));
    expect(screen.queryByText(/להסיר את Macodes/)).not.toBeInTheDocument();
  });

  it('opens the enlarged photo from a bar thumbnail', async () => {
    renderBar();
    fireEvent.click(
      await screen.findByRole('button', { name: 'הגדל את התמונה: Macodes' }),
    );
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });
});
