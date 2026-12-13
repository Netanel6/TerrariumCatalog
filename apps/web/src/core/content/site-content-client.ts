import { getApp, getApps, initializeApp } from 'firebase/app';
import { doc, getDoc, getFirestore } from 'firebase/firestore';
import { firebaseWebConfig } from '@/core/config/firebase';
import { decodeSiteContent, type SiteContent } from './SiteContent';

let pending: Promise<SiteContent> | undefined;

/** Reads siteSettings/landingPage once per page load. Read-only. A failed read can be retried. */
export function loadSiteContent(): Promise<SiteContent> {
  if (!pending) {
    pending = (async () => {
      const app =
        getApps().length > 0 ? getApp() : initializeApp(firebaseWebConfig);
      const snapshot = await getDoc(
        doc(getFirestore(app), 'siteSettings', 'landingPage'),
      );
      return decodeSiteContent(snapshot.data() ?? {});
    })();
    pending.catch(() => {
      pending = undefined;
    });
  }
  return pending;
}
