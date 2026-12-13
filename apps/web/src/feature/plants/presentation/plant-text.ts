const shekel = new Intl.NumberFormat('he-IL', {
  style: 'currency',
  currency: 'ILS',
  maximumFractionDigits: 0,
});

export function formatPrice(amount: number): string {
  return shekel.format(amount);
}

/** Absolute link to a plant. Uses the editable share link when one is set. */
export function plantShareUrl(
  plant: { slug: string; shareUrl?: string },
  origin: string,
): string {
  return plant.shareUrl ?? `${origin}/catalog/${plant.slug}`;
}
