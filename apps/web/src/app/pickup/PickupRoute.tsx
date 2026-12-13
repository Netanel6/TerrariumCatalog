'use client';

import { useSiteContent } from '@/core/content/useSiteContent';
import { PickupScreen } from '@/feature/pickup/presentation/PickupScreen';

/** Loads the site settings in the browser and renders the Pickup screen. */
export function PickupRoute() {
  const site = useSiteContent();
  if (site.status === 'loading') return <p>טוען…</p>;
  if (site.status === 'error') {
    return <p>לא הצלחנו לטעון את העמוד. נסו שוב מאוחר יותר.</p>;
  }
  return <PickupScreen content={site.content} />;
}
