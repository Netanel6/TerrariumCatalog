'use client';

import { firebaseWebConfig } from '@/core/config/firebase';
import { useSiteContent } from '@/core/content/useSiteContent';
import { getPlantRepository } from '@/feature/plants/data/plant-client';
import { PlantCatalog } from '@/feature/plants/presentation/PlantCatalog';
import { useSelection } from '@/feature/selection/presentation/SelectionProvider';

/** Creates the repository in the browser and connects the catalog to the shared selection. */
export function CatalogRoute() {
  const { isSelected, toggle, sync } = useSelection();
  const site = useSiteContent();
  return (
    <PlantCatalog
      repository={getPlantRepository()}
      bucket={firebaseWebConfig.storageBucket}
      selection={{ isSelected, toggle, sync }}
      whatsappUrl={site.status === 'ready' ? site.content.whatsappUrl : ''}
    />
  );
}
