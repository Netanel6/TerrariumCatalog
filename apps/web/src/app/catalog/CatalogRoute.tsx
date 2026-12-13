'use client';

import { firebaseWebConfig } from '@/core/config/firebase';
import { getPlantRepository } from '@/feature/plants/data/plant-client';
import { PlantCatalog } from '@/feature/plants/presentation/PlantCatalog';

/** Creates the repository in the browser and hands it to the catalog screen. */
export function CatalogRoute() {
  return (
    <PlantCatalog
      repository={getPlantRepository()}
      bucket={firebaseWebConfig.storageBucket}
    />
  );
}
