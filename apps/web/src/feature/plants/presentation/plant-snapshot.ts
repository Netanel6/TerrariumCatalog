import { effectivePrice } from '../domain/plant-invariants';
import type { Plant } from '../domain/Plant';
import { publicImageUrl } from '../domain/image-url';

/** Shape the shared selection stores for a plant. Built here, so the selection feature stays separate. */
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

export function snapshotOf(plant: Plant, bucket: string): PlantSnapshot {
  const first = plant.images[0];
  return {
    plantId: plant.id,
    slug: plant.slug,
    name: plant.name,
    unitPrice: effectivePrice(plant),
    regularPrice: plant.price,
    imageUrl: first ? publicImageUrl(bucket, first.storagePath) : '',
    images: plant.images.map((image) =>
      publicImageUrl(bucket, image.storagePath),
    ),
    imageLabels: plant.images.map((image) => image.label ?? ''),
    description: plant.description,
    available: plant.available,
  };
}
