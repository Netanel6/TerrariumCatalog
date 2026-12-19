import { describe, expect, it, vi } from 'vitest';
import {
  FIREBASE_DEV,
  FIREBASE_PROD,
  firebaseWebConfig,
  readFirebaseConfig,
  selectFirebaseConfig,
} from '@/core/config/firebase';
import type { Category, Plant } from '@/feature/plants/domain/Plant';
import {
  effectivePrice,
  validatePlants,
} from '@/feature/plants/domain/plant-invariants';
import { visibleCategories } from '@/feature/plants/domain/categories';
import {
  decodeCategory,
  decodeMiscItem,
  decodePlant,
  PlantDataError,
} from '@/feature/plants/data/plant-mapper';
import { seedCategories, seedPlants } from '@/feature/plants/data/seed';

const categories: Category[] = seedCategories.map((c) => ({ ...c }));
const seedDecoded: Plant[] = seedPlants.map((p) => decodePlant(p.id, p.doc));

function plant(overrides: Partial<Plant> = {}): Plant {
  return {
    id: 'p1',
    slug: 'sample-plant',
    name: 'Sample',
    categoryIds: ['orchids'],
    price: 100,
    available: true,
    description: '',
    images: [],
    ...overrides,
  };
}

describe('seed data', () => {
  it('ports all 15 plants from the mockup and passes every invariant', () => {
    expect(seedDecoded).toHaveLength(15);
    expect(validatePlants(seedDecoded, categories)).toEqual([]);
  });

  it('gives the two same-named plants distinct slugs', () => {
    const named = seedDecoded.filter(
      (p) => p.name === 'סחלב תכשיט Macodes Petola',
    );
    expect(named.map((p) => p.slug)).toEqual([
      'macodes-petola-small',
      'macodes-petola-large',
    ]);
  });

  it('keeps the mockup sale prices and availability', () => {
    const plant1 = seedDecoded.find((p) => p.id === '1');
    expect(plant1?.salePrice).toBe(80);
    expect(seedDecoded.find((p) => p.id === '15')?.available).toBe(false);
  });
});

describe('validatePlants', () => {
  it('reports a duplicate slug', () => {
    const issues = validatePlants(
      [plant({ id: 'a', slug: 'same' }), plant({ id: 'b', slug: 'same' })],
      categories,
    );
    expect(issues.map((i) => i.message)).toContain('duplicate slug "same"');
  });

  it('reports a duplicate id', () => {
    const issues = validatePlants(
      [plant({ id: 'x', slug: 'a' }), plant({ id: 'x', slug: 'b' })],
      categories,
    );
    expect(issues.map((i) => i.message)).toContain('duplicate id');
  });

  it('rejects a slug that is not URL-safe', () => {
    const issues = validatePlants([plant({ slug: 'Not Safe' })], categories);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toMatch(/not URL-safe/);
  });

  it('rejects an unknown category', () => {
    const issues = validatePlants(
      [plant({ categoryIds: ['nope'] })],
      categories,
    );
    expect(issues[0]?.message).toBe('unknown category "nope"');
  });

  it('accepts a plant in several categories and reports each unknown one', () => {
    expect(
      validatePlants(
        [plant({ categoryIds: ['orchids', 'ferns'] })],
        categories,
      ),
    ).toEqual([]);
    const issues = validatePlants(
      [plant({ categoryIds: ['orchids', 'nope', 'zzz'] })],
      categories,
    );
    expect(issues.map((i) => i.message)).toEqual([
      'unknown category "nope"',
      'unknown category "zzz"',
    ]);
  });

  it('rejects a plant with no category', () => {
    expect(
      validatePlants([plant({ categoryIds: [] })], categories)[0]?.message,
    ).toBe('plant has no category');
  });

  it('rejects a sale price that is not lower than the price', () => {
    expect(
      validatePlants([plant({ salePrice: 100 })], categories)[0]?.message,
    ).toBe('sale price must be lower than price');
    expect(
      validatePlants([plant({ salePrice: 120 })], categories)[0]?.message,
    ).toBe('sale price must be lower than price');
  });

  it('rejects fractional or zero prices', () => {
    expect(
      validatePlants([plant({ price: 10.5 })], categories)[0]?.message,
    ).toMatch(/whole number/);
    expect(
      validatePlants([plant({ price: 0 })], categories)[0]?.message,
    ).toMatch(/whole number/);
  });

  it('rejects an empty name and an image without a storage path', () => {
    const issues = validatePlants(
      [plant({ name: '  ', images: [{ storagePath: '', alt: '' }] })],
      categories,
    );
    expect(issues.map((i) => i.message)).toEqual([
      'name is empty',
      'image has no storage path',
    ]);
  });
});

describe('effectivePrice', () => {
  it('uses the sale price only when it is a real discount', () => {
    expect(effectivePrice({ price: 100, salePrice: 80 })).toBe(80);
    expect(effectivePrice({ price: 100, salePrice: 100 })).toBe(100);
    expect(effectivePrice({ price: 100 })).toBe(100);
  });
});

describe('visibleCategories', () => {
  it('shows a category when at least one plant lists it, even with others', () => {
    const onlyMulti: Plant[] = [
      plant({ id: 'x', categoryIds: ['mosses', 'climbers'] }),
    ];
    expect(visibleCategories(categories, onlyMulti).map((c) => c.id)).toEqual([
      'mosses',
      'climbers',
    ]);
  });

  it('hides categories with no plants and keeps display order', () => {
    const visible = visibleCategories(categories, seedDecoded).map(
      (c) => c.name,
    );
    expect(visible).toEqual(['סחלבים', 'טחבים', 'שרכים', 'מטפסים', 'אחר']);
    expect(visible).not.toContain('מיניאטוריים');
    expect(visible).not.toContain('שונות');
  });
});

describe('decodePlant categories', () => {
  const base = { slug: 's', name: 'n', price: 10, available: true };

  it('reads the categoryIds array and drops duplicates', () => {
    expect(
      decodePlant('m1', { ...base, categoryIds: ['a', 'b', 'a'] }).categoryIds,
    ).toEqual(['a', 'b']);
  });

  it('reads an old single categoryId as a one-item list', () => {
    expect(decodePlant('m2', { ...base, categoryId: 'a' }).categoryIds).toEqual(
      ['a'],
    );
  });

  it('prefers categoryIds when both fields exist', () => {
    expect(
      decodePlant('m3', { ...base, categoryId: 'old', categoryIds: ['new'] })
        .categoryIds,
    ).toEqual(['new']);
  });

  it('rejects an empty categoryIds list and a non-text entry', () => {
    expect(() => decodePlant('m4', { ...base, categoryIds: [] })).toThrow(
      /categoryIds must not be empty/,
    );
    expect(() => decodePlant('m5', { ...base, categoryIds: [1] })).toThrow(
      /categoryIds\[0\] must be text/,
    );
  });
});

describe('decodeMiscItem', () => {
  it('decodes a misc item without categories', () => {
    const item = decodeMiscItem('pot-1', {
      slug: 'clay-pot',
      name: 'עציץ חרס',
      price: 25,
      salePrice: 20,
      available: true,
      description: 'עציץ קטן',
    });
    expect(item).toEqual({
      id: 'pot-1',
      slug: 'clay-pot',
      name: 'עציץ חרס',
      price: 25,
      salePrice: 20,
      available: true,
      description: 'עציץ קטן',
      images: [],
    });
    expect(item).not.toHaveProperty('categoryIds');
  });
});

describe('decodePlant', () => {
  it('treats null and missing optional fields as absent', () => {
    const decoded = decodePlant('d1', {
      slug: 's',
      name: 'n',
      categoryId: 'c',
      price: 10,
      salePrice: null,
      available: true,
    });
    expect(decoded).not.toHaveProperty('salePrice');
    expect(decoded).not.toHaveProperty('size');
    expect(decoded.description).toBe('');
    expect(decoded.images).toEqual([]);
  });

  it('names the document and field when a type is wrong', () => {
    expect(() =>
      decodePlant('d2', {
        slug: 's',
        name: 'n',
        categoryId: 'c',
        price: '10',
        available: true,
      }),
    ).toThrow(new PlantDataError('d2', 'price must be a number'));
  });

  it('rejects a non-boolean availability', () => {
    expect(() =>
      decodePlant('d3', {
        slug: 's',
        name: 'n',
        categoryId: 'c',
        price: 10,
        available: 'yes',
      }),
    ).toThrow(/available must be true or false/);
  });

  it('decodes a category and rejects a missing order', () => {
    expect(decodeCategory('c1', { name: 'סחלבים', order: 1 })).toEqual({
      id: 'c1',
      name: 'סחלבים',
      order: 1,
    });
    expect(() => decodeCategory('c2', { name: 'x' })).toThrow(
      /order must be a number/,
    );
  });
});

const PROJECTS = { dev: 'orstinyverse-dev', prod: 'orstinyverse' } as const;

describe('selectFirebaseConfig', () => {
  const select = (value: string | undefined) =>
    selectFirebaseConfig({ NEXT_PUBLIC_APP_ENV: value });

  it('defaults to dev when the variable is missing, empty or dev', () => {
    expect(selectFirebaseConfig({})).toBe(FIREBASE_DEV);
    expect(select(undefined)).toBe(FIREBASE_DEV);
    expect(select('')).toBe(FIREBASE_DEV);
    expect(select('dev')).toBe(FIREBASE_DEV);
  });

  it('selects prod only for the exact value prod', () => {
    expect(select('prod')).toBe(FIREBASE_PROD);
  });

  it.each(['Prod', 'PROD', 'production', 'prd', ' prod', 'staging'])(
    'throws for %j instead of falling back',
    (value) => {
      expect(() => select(value)).toThrow(/NEXT_PUBLIC_APP_ENV/);
    },
  );

  it('keeps dev and prod complete and in their own project', () => {
    for (const [name, config] of [
      ['dev', FIREBASE_DEV],
      ['prod', FIREBASE_PROD],
    ] as const) {
      const id = PROJECTS[name];
      expect(config.projectId).toBe(id);
      expect(config.authDomain).toBe(`${id}.firebaseapp.com`);
      expect(config.storageBucket).toBe(`${id}.firebasestorage.app`);
      expect(Object.values(config).every((v) => v.length > 0)).toBe(true);
    }
    expect(FIREBASE_DEV.appId).not.toBe(FIREBASE_PROD.appId);
    expect(FIREBASE_DEV.apiKey).not.toBe(FIREBASE_PROD.apiKey);
  });

  it('exports dev as the runtime config when the test env sets no app env', () => {
    expect(process.env.NEXT_PUBLIC_APP_ENV ?? '').toBe('');
    expect(firebaseWebConfig).toBe(FIREBASE_DEV);
  });
});

describe('readFirebaseConfig', () => {
  const complete = {
    NEXT_PUBLIC_FIREBASE_API_KEY: 'k',
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'd',
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'fixture-project',
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: 'b',
    NEXT_PUBLIC_FIREBASE_APP_ID: 'a',
  };

  it('returns the config when every value is set', () => {
    expect(readFirebaseConfig(complete).projectId).toBe('fixture-project');
  });

  it('names every missing value instead of failing silently', () => {
    expect(() =>
      readFirebaseConfig({ NEXT_PUBLIC_FIREBASE_API_KEY: 'k' }),
    ).toThrow(
      /NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID/,
    );
  });
});

const fakeDocs = vi.hoisted(() => ({
  collections: {} as Record<
    string,
    { id: string; data: () => Record<string, unknown> }[]
  >,
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, name: string) => ({ name }),
  query: (ref: object, constraint: object) => ({ ...ref, ...constraint }),
  where: (field: string, _op: string, value: unknown) => ({ field, value }),
  getDocs: async (ref: { name: string; field?: string; value?: unknown }) => {
    const docs = fakeDocs.collections[ref.name] ?? [];
    const filtered = ref.field
      ? docs.filter((doc) => doc.data()[ref.field as string] === ref.value)
      : docs;
    return { docs: filtered };
  },
}));

describe('FirestorePlantRepository', () => {
  it('reads categories in order, plants, and finds a plant by slug', async () => {
    const { FirestorePlantRepository } =
      await import('@/feature/plants/data/firestore-plant-repository');
    fakeDocs.collections.categories = [
      { id: 'ferns', data: () => ({ name: 'שרכים', order: 3 }) },
      { id: 'orchids', data: () => ({ name: 'סחלבים', order: 1 }) },
    ];
    fakeDocs.collections.plants = seedPlants.map((p) => ({
      id: p.id,
      data: () => ({ ...p.doc }),
    }));

    const repo = new FirestorePlantRepository({} as never);
    expect((await repo.listCategories()).map((c) => c.id)).toEqual([
      'orchids',
      'ferns',
    ]);
    expect(await repo.listPlants()).toHaveLength(15);
    expect((await repo.findPlantBySlug('ficus-quercifolia'))?.id).toBe('6');
    expect(await repo.findPlantBySlug('missing')).toBeUndefined();
  });

  it('leaves out plants marked showOnWebsite false', async () => {
    const { FirestorePlantRepository } =
      await import('@/feature/plants/data/firestore-plant-repository');
    fakeDocs.collections.plants = seedPlants.map((p) => ({
      id: p.id,
      data: () => ({
        ...p.doc,
        ...(p.id === '6' ? { showOnWebsite: false } : {}),
      }),
    }));

    const repo = new FirestorePlantRepository({} as never);
    expect(await repo.listPlants()).toHaveLength(14);
    expect(await repo.findPlantBySlug('ficus-quercifolia')).toBeUndefined();
  });

  it('rejects a non-boolean showOnWebsite and names the document', async () => {
    const { FirestorePlantRepository } =
      await import('@/feature/plants/data/firestore-plant-repository');
    fakeDocs.collections.plants = [
      {
        id: 'x9',
        data: () => ({ ...seedPlants[0]!.doc, showOnWebsite: 'no' }),
      },
    ];
    const repo = new FirestorePlantRepository({} as never);
    await expect(repo.listPlants()).rejects.toThrow(
      new PlantDataError('x9', 'showOnWebsite must be true or false'),
    );
  });
});
