import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { firebaseWebConfig } from '@/core/config/firebase';
import type { AboutRepository } from '../domain/AboutContent';
import { FirestoreAboutRepository } from './firestore-about-repository';

let repository: AboutRepository | undefined;

/** Browser-side About repository, created once. Read-only. */
export function getAboutRepository(): AboutRepository {
  if (!repository) {
    const app =
      getApps().length > 0 ? getApp() : initializeApp(firebaseWebConfig);
    repository = new FirestoreAboutRepository(getFirestore(app));
  }
  return repository;
}
