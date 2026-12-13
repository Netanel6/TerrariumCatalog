import type { Category, MiscItem, Plant } from './Plant';

/** Read side of the plant data. The web app never writes. */
export interface PlantRepository {
  listCategories(): Promise<Category[]>;
  listPlants(): Promise<Plant[]>;
  listMisc(): Promise<MiscItem[]>;
  findPlantBySlug(slug: string): Promise<Plant | undefined>;
}
