import type { Category, Plant } from './Plant';

/**
 * Categories that have at least one plant, in display order.
 * Empty categories are hidden, as decided for v1.
 */
export function visibleCategories(
  categories: readonly Category[],
  plants: readonly Plant[],
): Category[] {
  const used = new Set(plants.flatMap((plant) => plant.categoryIds));
  return categories
    .filter((category) => used.has(category.id))
    .sort((a, b) => a.order - b.order);
}
