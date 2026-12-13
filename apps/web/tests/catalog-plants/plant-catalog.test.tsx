import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlantRepository } from '@/feature/plants/domain/PlantRepository';
import { publicImageUrl } from '@/feature/plants/domain/image-url';
import { decodePlant } from '@/feature/plants/data/plant-mapper';
import { seedCategories, seedPlants } from '@/feature/plants/data/seed';
import { PlantCatalog } from '@/feature/plants/presentation/PlantCatalog';

const categories = seedCategories.map((c) => ({ ...c }));
const plants = seedPlants.map((p) => decodePlant(p.id, p.doc));

function repository(overrides: Partial<PlantRepository> = {}): PlantRepository {
  return {
    listCategories: async () => categories,
    listPlants: async () => plants,
    listMisc: async () => [],
    findPlantBySlug: async () => undefined,
    ...overrides,
  };
}

const noSelection = {
  isSelected: () => false,
  toggle: () => undefined,
  sync: () => undefined,
};

function renderCatalog(repo: PlantRepository = repository()) {
  return render(
    <PlantCatalog
      repository={repo}
      bucket="orstinyverse.firebasestorage.app"
      selection={noSelection}
      whatsappUrl=""
    />,
  );
}

describe('PlantCatalog', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows plant names and prices, with the sale price first', async () => {
    renderCatalog();
    expect(
      await screen.findByRole('heading', { name: 'Pyrrosia Nummularifolia' }),
    ).toBeInTheDocument();
    const card = screen
      .getByRole('heading', { name: 'Pyrrosia Nummularifolia' })
      .closest('article')!;
    expect(within(card).getByText('מבצע')).toBeInTheDocument();
    expect(card.textContent).toContain('35');
  });

  it('lists only categories that have plants, and an "all" chip first', async () => {
    renderCatalog();
    await screen.findByRole('heading', { name: 'Pyrrosia Nummularifolia' });
    const chips = screen
      .getAllByRole('button', { pressed: false })
      .map((b) => b.textContent);
    expect(
      screen.getByRole('button', { name: 'הכל', pressed: true }),
    ).toBeInTheDocument();
    expect(chips).not.toContain('מיניאטוריים');
    expect(chips).not.toContain('שונות');
    expect(chips).toContain('סחלבים');
  });

  it('filters the grid by category', async () => {
    renderCatalog();
    await screen.findByRole('heading', { name: 'Pyrrosia Nummularifolia' });
    fireEvent.click(screen.getByRole('button', { name: 'טחבים' }));
    expect(
      screen.getByRole('heading', { name: 'טחב כריות' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Ficus quercifolia' }),
    ).toBeNull();
  });

  it('shows a plant under every category in its list', async () => {
    const both = plants.map((plant) =>
      plant.slug === 'ficus-quercifolia'
        ? { ...plant, categoryIds: ['climbers', 'miniatures'] }
        : plant,
    );
    renderCatalog(repository({ listPlants: async () => both }));
    await screen.findByRole('heading', { name: 'Ficus quercifolia' });
    fireEvent.click(screen.getByRole('button', { name: 'מיניאטוריים' }));
    expect(
      screen.getByRole('heading', { name: 'Ficus quercifolia' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Pyrrosia Nummularifolia' }),
    ).toBeNull();
  });

  it('shows the misc list from its own collection, with detail links', async () => {
    const misc = [
      {
        id: 'sample-clay-pot',
        slug: 'clay-pot-small',
        name: 'עציץ חרס קטן',
        price: 25,
        available: true,
        description: 'עציץ לבדיקה',
        images: [],
      },
    ];
    renderCatalog(repository({ listMisc: async () => misc }));
    await screen.findByRole('heading', { name: 'Pyrrosia Nummularifolia' });
    fireEvent.click(screen.getByRole('button', { name: 'שונות' }));
    expect(
      screen.getByRole('heading', { name: 'עציץ חרס קטן' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Pyrrosia Nummularifolia' }),
    ).toBeNull();
    expect(screen.getByRole('link', { name: 'עציץ חרס קטן' })).toHaveAttribute(
      'href',
      '/catalog/clay-pot-small',
    );
  });

  it('hides the misc chip when the misc collection is empty', async () => {
    renderCatalog();
    await screen.findByRole('heading', { name: 'Pyrrosia Nummularifolia' });
    expect(screen.queryByRole('button', { name: 'שונות' })).toBeNull();
  });

  it('disables the selection box for unavailable plants', async () => {
    renderCatalog();
    const box = await screen.findByRole('checkbox', {
      name: /Ficus quercifolia/,
    });
    expect(box).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: /Begonia Negrosensis/ }),
    ).toBeEnabled();
  });

  it('copies the absolute link and reports the result in a live region', async () => {
    renderCatalog();
    await screen.findByRole('heading', { name: 'Begonia Negrosensis' });
    const card = screen
      .getByRole('heading', { name: 'Begonia Negrosensis' })
      .closest('article')!;
    fireEvent.click(
      within(card).getByRole('button', { name: 'שיתוף Begonia Negrosensis' }),
    );
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      `${window.location.origin}/catalog/begonia-negrosensis`,
    );
    expect(await within(card).findByText('הקישור הועתק')).toBeInTheDocument();
  });

  it('reports a failed copy instead of failing silently', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });
    renderCatalog();
    await screen.findByRole('heading', { name: 'Begonia Negrosensis' });
    const card = screen
      .getByRole('heading', { name: 'Begonia Negrosensis' })
      .closest('article')!;
    fireEvent.click(
      within(card).getByRole('button', { name: 'שיתוף Begonia Negrosensis' }),
    );
    expect(
      await within(card).findByText('לא הצלחנו להעתיק את הקישור'),
    ).toBeInTheDocument();
  });

  it('shows an alert when the data cannot be loaded', async () => {
    renderCatalog(
      repository({
        listPlants: async () => Promise.reject(new Error('offline')),
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'לא הצלחנו לטעון',
    );
  });

  it('builds public Storage URLs with the encoded path', () => {
    expect(publicImageUrl('bucket.example', 'plants/7/1 a.jpg')).toBe(
      'https://firebasestorage.googleapis.com/v0/b/bucket.example/o/plants%2F7%2F1%20a.jpg?alt=media',
    );
  });

  it('opens the enlarged photo when a card photo is tapped', async () => {
    const [first] = plants;
    const withPhoto = {
      ...first!,
      images: [{ storagePath: 'plants/p/a.jpg', alt: 'תמונת בדיקה' }],
    };
    renderCatalog(repository({ listPlants: async () => [withPhoto] }));
    const button = await screen.findByRole('button', {
      name: 'הגדל את התמונה: תמונת בדיקה',
    });
    fireEvent.click(button);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('opens the enlarged photo on the photo that was tapped', async () => {
    const [first] = plants;
    const threePhotos = {
      ...first!,
      images: [
        { storagePath: 'plants/p/a.jpg', alt: 'תמונה ראשונה' },
        { storagePath: 'plants/p/b.jpg', alt: 'תמונה שנייה' },
        { storagePath: 'plants/p/c.jpg', alt: 'תמונה שלישית' },
      ],
    };
    renderCatalog(repository({ listPlants: async () => [threePhotos] }));
    fireEvent.click(await screen.findByRole('button', { name: 'תמונה 2' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'הגדל את התמונה: תמונה שנייה' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('button', { name: 'תמונה 2' }),
    ).toHaveAttribute('aria-current', 'true');
    expect(
      within(dialog).getByRole('img', { name: 'תמונה שנייה' }),
    ).toBeInTheDocument();
  });

  it('shows no "more" button when a plant has no description', async () => {
    const [first] = plants;
    const withoutText = { ...first!, description: '' };
    renderCatalog(repository({ listPlants: async () => [withoutText] }));
    await screen.findByRole('heading', { name: withoutText.name });
    expect(
      screen.queryByRole('button', { name: 'עוד' }),
    ).not.toBeInTheDocument();
  });
});
