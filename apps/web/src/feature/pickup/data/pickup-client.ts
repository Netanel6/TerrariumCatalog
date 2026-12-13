import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { firebaseWebConfig } from '@/core/config/firebase';
import type { PickupRepository } from '../domain/PickupContent';
import { FirestorePickupRepository } from './firestore-pickup-repository';

let repository: PickupRepository | undefined;

/** Browser-side Pickup repository, created once. Read-only. */
export function getPickupRepository(): PickupRepository {
  if (!repository) {
    const app =
      getApps().length > 0 ? getApp() : initializeApp(firebaseWebConfig);
    repository = new FirestorePickupRepository(getFirestore(app));
  }
  return repository;
}
