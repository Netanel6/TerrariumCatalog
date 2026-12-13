/** One pickup option or tip, as stored in the site settings. */
export type PickupItem = Readonly<{
  title: string;
  subtitle: string;
  /** Icon key from the settings: pin, box, calendar, photo, bookmark. Unknown keys show no icon. */
  icon: string;
}>;

export type PickupContent = Readonly<{
  options: readonly PickupItem[];
  goodToKnow: readonly PickupItem[];
}>;

export interface PickupRepository {
  load(): Promise<PickupContent>;
}
