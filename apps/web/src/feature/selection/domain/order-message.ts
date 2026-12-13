// Bidi isolates keep Latin plant names readable inside the Hebrew sentence.
const FSI = '⁨';
const PDI = '⁩';

export type OrderMessageLine = Readonly<{
  name: string;
  quantity: number;
  unitPrice: number;
}>;

/** Plain text only, no emoji. The greeting comes from site settings. Exact output is covered by tests. */
export function buildOrderMessage(
  greeting: string,
  lines: readonly OrderMessageLine[],
  total: number,
): string {
  const rows = lines.map(
    (line) =>
      `• ${FSI}${line.name}${PDI} × ${line.quantity} = ₪${line.quantity * line.unitPrice}`,
  );
  const head = greeting ? [greeting] : [];
  return [...head, ...rows, `סה״כ: ₪${total}`].join('\n');
}

/**
 * Order link built from the one WhatsApp URL in site settings (https://wa.me/<number>...).
 * Keeps the number and drops any prefilled text, then sets the order message.
 */
export function whatsappOrderUrl(whatsappUrl: string, message: string): string {
  const base = whatsappUrl.split('?')[0];
  return `${base}?text=${encodeURIComponent(message)}`;
}
