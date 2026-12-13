import {
  collection,
  getDocs,
  query,
  where,
  type Firestore,
} from 'firebase/firestore';
import type { Category, MiscItem, Plant } from '../domain/Plant';
import type { PlantRepository } from '../domain/PlantRepository';
import {
  decodeCategory,
  decodeMiscItem,
  decodePlant,
  isShownOnWebsite,
  type PlantDocument,
} from './plant-mapper';

/** Reads categories and plants from Firestore. Read-only: the web app never writes. */
export class FirestorePlantRepository implements PlantRepository {
  constructor(private readonly db: Firestore) {}

  async listCategories(): Promise<Category[]> {
    const snapshot = await getDocs(collection(this.db, 'categories'));
    return snapshot.docs
      .map((doc) => decodeCategory(doc.id, doc.data()))
      .sort((a, b) => a.order - b.order);
  }

  async listPlants(): Promise<Plant[]> {
    const snapshot = await getDocs(collection(this.db, 'plants'));
    return snapshot.docs
      .filter((doc) => isShownOnWebsite(doc.id, doc.data()))
      .map((doc) => decodePlant(doc.id, doc.data() as PlantDocument));
  }

  /** Non-plant items from the `misc` collection. Hidden items are left out, as for plants. */
  async listMisc(): Promise<MiscItem[]> {
    const snapshot = await getDocs(collection(this.db, 'misc'));
    return snapshot.docs
      .filter((doc) => isShownOnWebsite(doc.id, doc.data()))
      .map((doc) => decodeMiscItem(doc.id, doc.data() as PlantDocument));
  }

  async findPlantBySlug(slug: string): Promise<Plant | undefined> {
    const snapshot = await getDocs(
      query(collection(this.db, 'plants'), where('slug', '==', slug)),
    );
    const [doc] = snapshot.docs;
    if (!doc || !isShownOnWebsite(doc.id, doc.data())) return undefined;
    return decodePlant(doc.id, doc.data() as PlantDocument);
  }
}
