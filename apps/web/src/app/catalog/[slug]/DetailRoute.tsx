'use client';

import { usePathname } from 'next/navigation';
import { firebaseWebConfig } from '@/core/config/firebase';
import { getPlantRepository } from '@/feature/plants/data/plant-client';
import { PlantDetail } from '@/feature/plants/presentation/PlantDetail';
import { useSelection } from '@/feature/selection/presentation/SelectionProvider';

/** Reads the slug from the URL and connects the plant page to the shared selection. */
export function DetailRoute() {
  const pathname = usePathname();
  const { isSelected, toggle } = useSelection();
  return (
    <PlantDetail
      slug={slugFromPath(pathname)}
      repository={getPlantRepository()}
      bucket={firebaseWebConfig.storageBucket}
      selection={{ isSelected, toggle }}
    />
  );
}

export function slugFromPath(pathname: string): string {
  const match = /^\/catalog\/([^/]+)\/?$/.exec(pathname);
  return match?.[1] ? decodeURIComponent(match[1]) : '';
}
