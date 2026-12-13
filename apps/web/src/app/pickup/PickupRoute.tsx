'use client';

import { getPickupRepository } from '@/feature/pickup/data/pickup-client';
import { PickupScreen } from '@/feature/pickup/presentation/PickupScreen';

/** Creates the repository in the browser and passes it to the Pickup screen. */
export function PickupRoute() {
  return <PickupScreen repository={getPickupRepository()} />;
}
