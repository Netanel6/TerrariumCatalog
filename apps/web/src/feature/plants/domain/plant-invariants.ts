import type { Category, Plant } from './Plant';

export type PlantIssue = Readonly<{ plantId: string; message: string }>;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Price the customer pays for one unit. */
export function effectivePrice(
  plant: Pick<Plant, 'price' | 'salePrice'>,
): number {
  return plant.salePrice !== undefined && plant.salePrice < plant.price
    ? plant.salePrice
    : plant.price;
}

/**
 * Checks what the site relies on: unique ids and slugs, known categories,
 * whole-NIS prices with a real discount, and a valid image list.
 * Returns every problem found; an empty list means the data is usable.
 */
export function validatePlants(
  plants: readonly Plant[],
  categories: readonly Category[],
): PlantIssue[] {
  const issues: PlantIssue[] = [];
  const categoryIds = new Set(categories.map((category) => category.id));
  const ids = new Set<string>();
  const slugs = new Set<string>();

  for (const plant of plants) {
    const fail = (message: string) =>
      issues.push({ plantId: plant.id, message });

    if (ids.has(plant.id)) fail('duplicate id');
    ids.add(plant.id);

    if (!SLUG_PATTERN.test(plant.slug))
      fail(`slug "${plant.slug}" is not URL-safe`);
    if (slugs.has(plant.slug)) fail(`duplicate slug "${plant.slug}"`);
    slugs.add(plant.slug);

    if (!plant.name.trim()) fail('name is empty');
    if (plant.categoryIds.length === 0) fail('plant has no category');
    for (const categoryId of plant.categoryIds) {
      if (!categoryIds.has(categoryId))
        fail(`unknown category "${categoryId}"`);
    }

    if (!Number.isInteger(plant.price) || plant.price <= 0) {
      fail('price must be a positive whole number');
    }
    if (plant.salePrice !== undefined) {
      if (!Number.isInteger(plant.salePrice) || plant.salePrice <= 0) {
        fail('sale price must be a positive whole number');
      } else if (plant.salePrice >= plant.price) {
        fail('sale price must be lower than price');
      }
    }

    for (const image of plant.images) {
      if (!image.storagePath.trim()) fail('image has no storage path');
    }
  }

  return issues;
}
