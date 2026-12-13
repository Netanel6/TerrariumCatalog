import { doc, getDoc, type Firestore } from 'firebase/firestore';
import type { AboutContent, AboutRepository } from '../domain/AboutContent';

/** Reads the About content from siteSettings/landingPage. Read-only. */
export class FirestoreAboutRepository implements AboutRepository {
  constructor(private readonly db: Firestore) {}

  async load(): Promise<AboutContent> {
    const snapshot = await getDoc(doc(this.db, 'siteSettings', 'landingPage'));
    const data = snapshot.data() ?? {};
    const paths = Array.isArray(data.heroImagePaths) ? data.heroImagePaths : [];
    return {
      photoPaths: paths.filter(
        (path): path is string => typeof path === 'string' && path.length > 0,
      ),
      bio: typeof data.aboutText === 'string' ? data.aboutText.trim() : '',
    };
  }
}
