'use client';

import { firebaseWebConfig } from '@/core/config/firebase';
import { getAboutRepository } from '@/feature/about/data/about-client';
import { AboutScreen } from '@/feature/about/presentation/AboutScreen';

/** Creates the repository in the browser and passes it to the About screen. */
export function AboutRoute() {
  return (
    <AboutScreen
      repository={getAboutRepository()}
      bucket={firebaseWebConfig.storageBucket}
    />
  );
}
