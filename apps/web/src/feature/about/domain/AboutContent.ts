/** What the About page shows. Read from the site settings document. */
export type AboutContent = Readonly<{
  /** Storage paths of the gallery photos, in order. */
  photoPaths: readonly string[];
  /** Bio paragraph. Empty means the paragraph is not shown. */
  bio: string;
}>;

export interface AboutRepository {
  load(): Promise<AboutContent>;
}
