import type { Category, Plant } from './Plant';

/** Read side of the plant data. The web app never writes. */
export interface PlantRepository {
  listCategories(): Promise<Category[]>;
  listPlants(): Promise<Plant[]>;
  findPlantBySlug(slug: string): Promise<Plant | undefined>;
}
