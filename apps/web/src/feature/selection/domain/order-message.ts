// Bidi isolates keep Latin plant names readable inside the Hebrew sentence.
const FSI = '⁨';
const PDI = '⁩';

export type OrderMessageLine = Readonly<{
  name: string;
  quantity: number;
  unitPrice: number;
}>;

/** Plain text only, no emoji. Exact output is covered by tests. */
export function buildOrderMessage(
  lines: readonly OrderMessageLine[],
  total: number,
): string {
  const rows = lines.map(
    (line) =>
      `• ${FSI}${line.name}${PDI} × ${line.quantity} = ₪${line.quantity * line.unitPrice}`,
  );
  return ['שלום, אשמח להזמין:', ...rows, `סה״כ: ₪${total}`].join('\n');
}

/** wa.me link to the shop number, with the message prefilled. */
export function whatsappOrderUrl(
  whatsappNumber: string,
  message: string,
): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}
