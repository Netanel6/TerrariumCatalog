import { doc, getDoc, type Firestore } from 'firebase/firestore';
import type {
  PickupContent,
  PickupItem,
  PickupRepository,
} from '../domain/PickupContent';

function readItems(value: unknown): PickupItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item !== 'object' || item === null) return [];
    const { title, subtitle, icon } = item as Record<string, unknown>;
    if (typeof title !== 'string' || title.trim() === '') return [];
    return [
      {
        title,
        subtitle: typeof subtitle === 'string' ? subtitle : '',
        icon: typeof icon === 'string' ? icon : '',
      },
    ];
  });
}

/** Reads pickup options and tips from siteSettings/landingPage. Read-only. */
export class FirestorePickupRepository implements PickupRepository {
  constructor(private readonly db: Firestore) {}

  async load(): Promise<PickupContent> {
    const snapshot = await getDoc(doc(this.db, 'siteSettings', 'landingPage'));
    const data = snapshot.data() ?? {};
    return {
      options: readItems(data.pickupOptions),
      goodToKnow: readItems(data.goodToKnow),
    };
  }
}
