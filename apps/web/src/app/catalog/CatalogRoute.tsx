'use client';

import { firebaseWebConfig } from '@/core/config/firebase';
import { getPlantRepository } from '@/feature/plants/data/plant-client';
import { PlantCatalog } from '@/feature/plants/presentation/PlantCatalog';
import { useSelection } from '@/feature/selection/presentation/SelectionProvider';

/** Creates the repository in the browser and connects the catalog to the shared selection. */
export function CatalogRoute() {
  const { isSelected, toggle, sync } = useSelection();
  return (
    <PlantCatalog
      repository={getPlantRepository()}
      bucket={firebaseWebConfig.storageBucket}
      selection={{ isSelected, toggle, sync }}
    />
  );
}
