'use client';

import { firebaseWebConfig } from '@/core/config/firebase';
import { useSiteContent } from '@/core/content/useSiteContent';
import { AboutScreen } from '@/feature/about/presentation/AboutScreen';

/** Loads the site settings in the browser and renders the About screen. */
export function AboutRoute() {
  const site = useSiteContent();
  if (site.status === 'loading') return <p>טוען…</p>;
  if (site.status === 'error') {
    return <p>לא הצלחנו לטעון את העמוד. נסו שוב מאוחר יותר.</p>;
  }
  return (
    <AboutScreen
      content={site.content}
      bucket={firebaseWebConfig.storageBucket}
    />
  );
}
