import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { firebaseWebConfig } from '@/core/config/firebase';
import type { PlantRepository } from '../domain/PlantRepository';
import { FirestorePlantRepository } from './firestore-plant-repository';

let repository: PlantRepository | undefined;

/** Browser-side repository, created once. Read-only. */
export function getPlantRepository(): PlantRepository {
  if (!repository) {
    const app =
      getApps().length > 0 ? getApp() : initializeApp(firebaseWebConfig);
    repository = new FirestorePlantRepository(getFirestore(app));
  }
  return repository;
}
