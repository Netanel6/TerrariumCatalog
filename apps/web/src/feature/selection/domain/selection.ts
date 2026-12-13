/** One chosen plant. Name, price and image are a snapshot, refreshed when the catalog loads. */
export type SelectionLine = Readonly<{
  plantId: string;
  /** Empty for selections saved before slugs were stored; the name then has no link. */
  slug: string;
  name: string;
  /** Whole NIS, already the sale price when one applies. */
  unitPrice: number;
  /** Whole NIS, the regular price. Equals unitPrice when there is no sale. */
  regularPrice: number;
  /** First photo, used for thumbnails. */
  imageUrl: string;
  /** Every photo of the plant, in catalog order. */
  images: readonly string[];
  /** Label of each photo, same order as images; "" for none. Missing in selections saved before labels. */
  imageLabels?: readonly string[];
  description: string;
  quantity: number;
}>;

export type SelectionState = Readonly<{ lines: readonly SelectionLine[] }>;

/** What the catalog knows about a plant when it is chosen or refreshed. */
export type PlantSnapshot = Readonly<{
  plantId: string;
  slug: string;
  name: string;
  unitPrice: number;
  regularPrice: number;
  imageUrl: string;
  images: readonly string[];
  imageLabels?: readonly string[];
  description: string;
  available: boolean;
}>;

export type SelectionAction =
  | { type: 'add'; plant: PlantSnapshot }
  | { type: 'inc'; plantId: string }
  | { type: 'dec'; plantId: string }
  | { type: 'remove'; plantId: string }
  | { type: 'clear' }
  | { type: 'sync'; plants: readonly PlantSnapshot[] }
  | { type: 'hydrate'; lines: readonly SelectionLine[] };

export const MAX_QUANTITY = 99;
export const SELECTION_STORAGE_KEY = 'terrarium.selection.v1';

export const initialSelection: SelectionState = { lines: [] };

export function selectionReducer(
  state: SelectionState,
  action: SelectionAction,
): SelectionState {
  switch (action.type) {
    case 'add': {
      const { plant } = action;
      if (!plant.available) return state;
      if (state.lines.some((line) => line.plantId === plant.plantId))
        return state;
      const line: SelectionLine = {
        plantId: plant.plantId,
        slug: plant.slug,
        name: plant.name,
        unitPrice: plant.unitPrice,
        regularPrice: plant.regularPrice,
        imageUrl: plant.imageUrl,
        images: plant.images,
        ...(plant.imageLabels ? { imageLabels: plant.imageLabels } : {}),
        description: plant.description,
        quantity: 1,
      };
      return { lines: [...state.lines, line] };
    }
    case 'inc':
      return mapLine(state, action.plantId, (line) =>
        line.quantity < MAX_QUANTITY
          ? { ...line, quantity: line.quantity + 1 }
          : line,
      );
    case 'dec':
      // Going below 1 is not a decrement: the sheet asks first, then uses remove.
      return mapLine(state, action.plantId, (line) =>
        line.quantity > 1 ? { ...line, quantity: line.quantity - 1 } : line,
      );
    case 'remove':
      return {
        lines: state.lines.filter((line) => line.plantId !== action.plantId),
      };
    case 'clear':
      return initialSelection;
    case 'sync': {
      const byId = new Map(
        action.plants.map((plant) => [plant.plantId, plant]),
      );
      const lines: SelectionLine[] = [];
      for (const line of state.lines) {
        const plant = byId.get(line.plantId);
        // Dropped when the plant is gone or no longer available.
        if (!plant || !plant.available) continue;
        lines.push({
          ...line,
          slug: plant.slug,
          name: plant.name,
          unitPrice: plant.unitPrice,
          regularPrice: plant.regularPrice,
          imageUrl: plant.imageUrl,
          images: plant.images,
          ...(plant.imageLabels ? { imageLabels: plant.imageLabels } : {}),
          description: plant.description,
        });
      }
      return { lines };
    }
    case 'hydrate':
      return { lines: action.lines };
  }
}

function mapLine(
  state: SelectionState,
  plantId: string,
  change: (line: SelectionLine) => SelectionLine,
): SelectionState {
  let changed = false;
  const lines = state.lines.map((line) => {
    if (line.plantId !== plantId) return line;
    const next = change(line);
    if (next !== line) changed = true;
    return next;
  });
  return changed ? { lines } : state;
}

export function selectionCount(lines: readonly SelectionLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function selectionTotal(lines: readonly SelectionLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
}

/** Reads the saved selection. Anything that does not match the shape is dropped. */
export function parseStoredLines(raw: unknown): SelectionLine[] {
  if (!Array.isArray(raw)) return [];
  const lines: SelectionLine[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const value = item as Record<string, unknown>;
    const { plantId, name, unitPrice, imageUrl, quantity } = value;
    // Selections saved before photos and descriptions were stored read as one photo, no text.
    const images = Array.isArray(value.images)
      ? value.images.filter((url): url is string => typeof url === 'string')
      : [];
    const description =
      typeof value.description === 'string' ? value.description : '';
    // Labels are optional: older selections have none. Kept in step with the photos.
    const storedLabels = Array.isArray(value.imageLabels)
      ? value.imageLabels
      : [];
    const imageLabels = images.map((_, i) => {
      const label = storedLabels[i];
      return typeof label === 'string' ? label : '';
    });
    if (
      typeof plantId !== 'string' ||
      typeof name !== 'string' ||
      typeof unitPrice !== 'number' ||
      !Number.isInteger(unitPrice) ||
      typeof imageUrl !== 'string' ||
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY
    ) {
      continue;
    }
    if (lines.some((line) => line.plantId === plantId)) continue;
    // Selections saved before sale prices were shown have no regular price: no strike-through.
    const regularPrice =
      typeof value.regularPrice === 'number' &&
      Number.isInteger(value.regularPrice) &&
      value.regularPrice >= unitPrice
        ? value.regularPrice
        : unitPrice;
    lines.push({
      plantId,
      slug: typeof value.slug === 'string' ? value.slug : '',
      name,
      unitPrice,
      regularPrice,
      imageUrl,
      images: images.length > 0 ? images : imageUrl ? [imageUrl] : [],
      imageLabels: images.length > 0 ? imageLabels : [],
      description,
      quantity,
    });
  }
  return lines;
}
