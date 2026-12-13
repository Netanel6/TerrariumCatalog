/**
 * Editable site text and links, read from siteSettings/landingPage. Nothing here is a default:
 * an empty value means "show nothing" for that piece.
 */
export type PickupItem = Readonly<{
  title: string;
  subtitle: string;
  /** Icon key: pin, box, calendar, photo, bookmark. Unknown keys show no icon. */
  icon: string;
}>;

export type SiteContent = Readonly<{
  /** The one WhatsApp link for About, Pickup, the catalog and the floating button. Empty hides them. */
  whatsappUrl: string;
  /** Shop number in international digits (972...), for the order message. Empty hides that link. */
  whatsappPhone: string;
  catalogTitle: string;
  catalogIntro: string;
  /** Storage paths of the About gallery photos, in order. */
  aboutPhotoPaths: readonly string[];
  aboutText: string;
  aboutCallText: string;
  aboutCallButton: string;
  aboutCatalogButton: string;
  pickupTitle: string;
  pickupOptionsTitle: string;
  pickupOptions: readonly PickupItem[];
  goodToKnowTitle: string;
  goodToKnow: readonly PickupItem[];
  pickupCallButton: string;
}>;

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Israeli local numbers (052...) become international (97252...). Anything else is digits only. */
function internationalPhone(value: unknown): string {
  const digits = text(value).replace(/\D/g, '');
  if (!digits) return '';
  return digits.startsWith('0') ? `972${digits.slice(1)}` : digits;
}

function items(value: unknown): PickupItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry !== 'object' || entry === null) return [];
    const { title, subtitle, icon } = entry as Record<string, unknown>;
    const name = text(title);
    return name
      ? [{ title: name, subtitle: text(subtitle), icon: text(icon) }]
      : [];
  });
}

/** Turns the raw settings document into SiteContent. Missing or wrong-typed fields become empty. */
export function decodeSiteContent(data: Record<string, unknown>): SiteContent {
  const paths = Array.isArray(data.heroImagePaths) ? data.heroImagePaths : [];
  return {
    whatsappUrl: text(data.whatsappUrl),
    whatsappPhone: internationalPhone(data.whatsappPhoneNumber),
    catalogTitle: text(data.catalogTitle),
    catalogIntro: text(data.catalogIntro),
    aboutPhotoPaths: paths.flatMap((p) =>
      typeof p === 'string' && p ? [p] : [],
    ),
    aboutText: text(data.aboutText),
    aboutCallText: text(data.aboutCallText),
    aboutCallButton: text(data.aboutCallButton),
    aboutCatalogButton: text(data.aboutCatalogButton),
    pickupTitle: text(data.pickupTitle),
    pickupOptionsTitle: text(data.pickupOptionsTitle),
    pickupOptions: items(data.pickupOptions),
    goodToKnowTitle: text(data.goodToKnowTitle),
    goodToKnow: items(data.goodToKnow),
    pickupCallButton: text(data.pickupCallButton),
  };
}
