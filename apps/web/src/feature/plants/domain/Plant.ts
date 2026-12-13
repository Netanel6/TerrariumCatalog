export type PlantImage = Readonly<{
  /** Path inside Firebase Storage, for example "plants/7/1.jpg". */
  storagePath: string;
  alt: string;
  caption?: string;
  /** Free-text label shown on the card while this photo is the one on show. */
  label?: string;
}>;

export type Plant = Readonly<{
  /** Firestore document id. Stable key for selection, even when names repeat. */
  id: string;
  /** Unique, URL-safe, used in the detail route. */
  slug: string;
  name: string;
  /** Categories this plant is listed under. At least one; a plant can be in several. */
  categoryIds: readonly string[];
  /** Whole NIS. */
  price: number;
  /** Whole NIS. Valid only when lower than price. */
  salePrice?: number;
  available: boolean;
  description: string;
  size?: string;
  /** Editable share link. When missing, the site shares its own URL. */
  shareUrl?: string;
  images: readonly PlantImage[];
}>;

/** Non-plant item (pots, tools, ...). Lives in the `misc` collection and has no categories. */
export type MiscItem = Omit<Plant, 'categoryIds'>;

export type Category = Readonly<{
  id: string;
  name: string;
  /** Lower comes first. */
  order: number;
}>;
