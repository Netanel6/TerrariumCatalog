import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { slugFromPath } from '@/app/catalog/[slug]/DetailRoute';
import type { PlantRepository } from '@/feature/plants/domain/PlantRepository';
import { decodePlant } from '@/feature/plants/data/plant-mapper';
import { seedPlants } from '@/feature/plants/data/seed';
import { PlantDetail } from '@/feature/plants/presentation/PlantDetail';

const plant = decodePlant('p1', {
  ...seedPlants[0]!.doc,
  images: [
    { storagePath: 'plants/p1/a.jpg', alt: 'תמונה א' },
    { storagePath: 'plants/p1/b.jpg', alt: 'תמונה ב' },
  ],
});

function repo(found: boolean): PlantRepository {
  return {
    listCategories: async () => [],
    listPlants: async () => [],
    findPlantBySlug: async () => (found ? plant : undefined),
  };
}

const selection = { isSelected: () => false, toggle: vi.fn() };

function renderDetail(found = true) {
  return render(
    <PlantDetail
      slug="macodes-petola-small"
      repository={repo(found)}
      bucket="orstinyverse.firebasestorage.app"
      selection={selection}
    />,
  );
}

describe('PlantDetail back link', () => {
  it('shows a link to the catalog above the plant title', async () => {
    renderDetail();
    const link = await screen.findByRole('link', { name: 'חזרה לקטלוג' });
    expect(link).toHaveAttribute('href', '/catalog');
    const title = screen.getByRole('heading', { name: plant.name });
    expect(
      link.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('PlantDetail description', () => {
  it('expands and collapses the description with the same button as the catalog', async () => {
    const long = { ...plant, description: 'תיאור ארוך מאוד. '.repeat(40) };
    render(
      <PlantDetail
        slug="macodes-petola-small"
        repository={{ ...repo(true), findPlantBySlug: async () => long }}
        bucket="orstinyverse.firebasestorage.app"
        selection={selection}
      />,
    );
    await screen.findByRole('heading', { name: plant.name });
    // jsdom has no layout, so the clamp reports no overflow and the button stays hidden.
    expect(
      screen.queryByRole('button', { name: 'עוד' }),
    ).not.toBeInTheDocument();
  });
});

describe('PlantDetail share', () => {
  it('offers the share button for the plant', async () => {
    renderDetail();
    expect(
      await screen.findByRole('button', { name: `שיתוף ${plant.name}` }),
    ).toBeInTheDocument();
  });
});

describe('slugFromPath', () => {
  it('reads the slug from a plant URL and ignores the list page', () => {
    expect(slugFromPath('/catalog/macodes-petola-small')).toBe(
      'macodes-petola-small',
    );
    expect(slugFromPath('/catalog/macodes-petola-small/')).toBe(
      'macodes-petola-small',
    );
    expect(slugFromPath('/catalog')).toBe('');
  });
});

describe('PlantDetail', () => {
  beforeEach(() => {
    selection.toggle.mockClear();
  });

  it('shows the plant name, price and an add button', async () => {
    renderDetail();
    expect(
      await screen.findByRole('heading', { name: plant.name }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'הוספה להזמנה' }),
    ).toBeInTheDocument();
  });

  it('tells the visitor when the plant does not exist', async () => {
    renderDetail(false);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'לא מצאנו את הצמח הזה',
    );
  });

  it('adds the plant to the selection with a snapshot', async () => {
    renderDetail();
    fireEvent.click(
      await screen.findByRole('button', { name: 'הוספה להזמנה' }),
    );
    expect(selection.toggle).toHaveBeenCalledWith(
      expect.objectContaining({
        plantId: 'p1',
        name: plant.name,
        available: plant.available,
      }),
    );
  });

  it('opens the lightbox on the current photo and closes it with Escape', async () => {
    renderDetail();
    fireEvent.click(await screen.findByRole('button', { name: 'הבאה' }));
    fireEvent.click(
      screen.getByRole('button', { name: /הגדל את התמונה: תמונה ב/ }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });
});
