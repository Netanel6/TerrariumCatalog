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
  const content = site.status === 'ready' ? site.content : null;
  return (
    <>
      {content?.catalogTitle ? <h1>{content.catalogTitle}</h1> : null}
      {content?.catalogIntro ? <p>{content.catalogIntro}</p> : null}
      <PlantCatalog
        repository={getPlantRepository()}
        bucket={firebaseWebConfig.storageBucket}
        selection={{ isSelected, toggle, sync }}
        whatsappUrl={content?.whatsappUrl ?? ''}
      />
    </>
  );
}
