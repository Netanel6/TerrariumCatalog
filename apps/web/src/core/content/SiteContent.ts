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
  /** wa.me link built from whatsappPhoneNumber and whatsappGreeting. Used by About, Pickup, the catalog and the floating button. Empty hides them. */
  whatsappUrl: string;
  /** Opening line of the order message. Empty sends the list without a greeting. */
  orderGreeting: string;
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

/** wa.me link to a number in international digits, with an optional prefilled text. Empty without a number. */
export function whatsappLink(phone: string, greeting = ''): string {
  if (!phone) return '';
  const base = `https://wa.me/${phone}`;
  return greeting ? `${base}?text=${encodeURIComponent(greeting)}` : base;
}

/** Turns the raw settings document into SiteContent. Missing or wrong-typed fields become empty. */
export function decodeSiteContent(data: Record<string, unknown>): SiteContent {
  const paths = Array.isArray(data.heroImagePaths) ? data.heroImagePaths : [];
  return {
    // whatsappPhoneNumber and whatsappGreeting are the single source for the general WhatsApp links.
    // The old whatsappUrl field is no longer read.
    whatsappUrl: whatsappLink(
      internationalPhone(data.whatsappPhoneNumber),
      text(data.whatsappGreeting),
    ),
    orderGreeting: text(data.orderGreeting),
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
