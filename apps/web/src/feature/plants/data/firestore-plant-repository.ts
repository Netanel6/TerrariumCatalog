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

  /**
   * Plant by slug. A misc item with that slug is served the same way, so misc items get a
   * detail page too. Plants win on a clash. Misc ids get the `misc:` prefix, as in the catalog.
   */
  async findPlantBySlug(slug: string): Promise<Plant | undefined> {
    const plant = await this.findPlant(slug);
    if (plant) return plant;
    const misc = await this.findMisc(slug);
    if (!misc) return undefined;
    return { ...misc, id: `misc:${misc.id}`, categoryIds: ['misc'] };
  }

  private async findPlant(slug: string): Promise<Plant | undefined> {
    const doc = await this.firstBySlug('plants', slug);
    return doc ? decodePlant(doc.id, doc.data() as PlantDocument) : undefined;
  }

  private async findMisc(slug: string): Promise<MiscItem | undefined> {
    const doc = await this.firstBySlug('misc', slug);
    return doc
      ? decodeMiscItem(doc.id, doc.data() as PlantDocument)
      : undefined;
  }

  private async firstBySlug(collectionName: 'plants' | 'misc', slug: string) {
    const snapshot = await getDocs(
      query(collection(this.db, collectionName), where('slug', '==', slug)),
    );
    const [doc] = snapshot.docs;
    if (!doc || !isShownOnWebsite(doc.id, doc.data())) return undefined;
    return doc;
  }
}
