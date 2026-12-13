import type { Category, MiscItem, Plant, PlantImage } from '../domain/Plant';

/** Shape of a Firestore plant document, as the admin app will write it. */
export type PlantDocument = {
  slug: unknown;
  name: unknown;
  categoryId?: unknown;
  categoryIds?: unknown;
  price: unknown;
  salePrice?: unknown;
  available: unknown;
  description?: unknown;
  size?: unknown;
  shareUrl?: unknown;
  images?: unknown;
};

export class PlantDataError extends Error {
  constructor(documentId: string, reason: string) {
    super(`Document "${documentId}": ${reason}`);
    this.name = 'PlantDataError';
  }
}

function text(documentId: string, field: string, value: unknown): string {
  if (typeof value !== 'string')
    throw new PlantDataError(documentId, `${field} must be text`);
  return value;
}

function optionalText(
  documentId: string,
  field: string,
  value: unknown,
): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return text(documentId, field, value);
}

function number(documentId: string, field: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new PlantDataError(documentId, `${field} must be a number`);
  }
  return value;
}

function decodeImages(documentId: string, value: unknown): PlantImage[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value))
    throw new PlantDataError(documentId, 'images must be a list');
  return value.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new PlantDataError(
        documentId,
        `images[${index}] must be an object`,
      );
    }
    const image = item as Record<string, unknown>;
    const caption = optionalText(
      documentId,
      `images[${index}].caption`,
      image.caption,
    );
    const label = optionalText(
      documentId,
      `images[${index}].label`,
      image.label,
    );
    return {
      storagePath: text(
        documentId,
        `images[${index}].storagePath`,
        image.storagePath,
      ),
      alt: text(documentId, `images[${index}].alt`, image.alt ?? ''),
      ...(caption !== undefined ? { caption } : {}),
      ...(label !== undefined ? { label } : {}),
    };
  });
}

/**
 * Category list of a plant. Reads `categoryIds` (array). Until every document is migrated,
 * a document that still has the old single `categoryId` text is read as a one-item list.
 */
function decodeCategoryIds(documentId: string, data: PlantDocument): string[] {
  if (Array.isArray(data.categoryIds)) {
    const ids = [
      ...new Set(
        data.categoryIds.map((value, index) =>
          text(documentId, `categoryIds[${index}]`, value),
        ),
      ),
    ];
    if (ids.length === 0)
      throw new PlantDataError(documentId, 'categoryIds must not be empty');
    return ids;
  }
  return [text(documentId, 'categoryId', data.categoryId)];
}

/** Fields shared by plants and misc items. Throws PlantDataError on a wrong type. */
function decodeItemFields(
  documentId: string,
  data: PlantDocument,
): Omit<Plant, 'categoryIds'> {
  const item = {
    id: documentId,
    slug: text(documentId, 'slug', data.slug),
    name: text(documentId, 'name', data.name),
    price: number(documentId, 'price', data.price),
    description:
      optionalText(documentId, 'description', data.description) ?? '',
    images: decodeImages(documentId, data.images),
  };
  if (data.available !== true && data.available !== false) {
    throw new PlantDataError(documentId, 'available must be true or false');
  }
  const salePrice =
    data.salePrice === undefined || data.salePrice === null
      ? undefined
      : number(documentId, 'salePrice', data.salePrice);
  const size = optionalText(documentId, 'size', data.size);
  const shareUrl = optionalText(documentId, 'shareUrl', data.shareUrl);
  return {
    ...item,
    available: data.available,
    ...(salePrice !== undefined ? { salePrice } : {}),
    ...(size !== undefined ? { size } : {}),
    ...(shareUrl !== undefined ? { shareUrl } : {}),
  };
}

/**
 * Turns one Firestore document into a Plant. Throws PlantDataError on a wrong type.
 * Cross-document rules (unique slugs, known categories) are checked by validatePlants.
 */
export function decodePlant(documentId: string, data: PlantDocument): Plant {
  return {
    ...decodeItemFields(documentId, data),
    categoryIds: decodeCategoryIds(documentId, data),
  };
}

/** Turns one `misc` document into a MiscItem. Misc items have no categories. */
export function decodeMiscItem(
  documentId: string,
  data: PlantDocument,
): MiscItem {
  return decodeItemFields(documentId, data);
}

/**
 * Owner's show/hide switch. A missing value means shown. Hidden plants are left out
 * by FirestorePlantRepository, so they never reach the catalog or a detail route.
 */
export function isShownOnWebsite(
  documentId: string,
  data: { showOnWebsite?: unknown },
): boolean {
  const value = data.showOnWebsite;
  if (value === undefined || value === null) return true;
  if (typeof value !== 'boolean')
    throw new PlantDataError(documentId, 'showOnWebsite must be true or false');
  return value;
}

export function decodeCategory(
  documentId: string,
  data: { name?: unknown; order?: unknown },
): Category {
  return {
    id: documentId,
    name: text(documentId, 'name', data.name),
    order: number(documentId, 'order', data.order),
  };
}
