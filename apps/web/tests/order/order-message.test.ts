import { describe, expect, it } from 'vitest';
import {
  buildOrderMessage,
  whatsappOrderUrl,
} from '@/feature/selection/domain/order-message';

const FSI = '⁨';
const PDI = '⁩';

describe('buildOrderMessage', () => {
  it('builds the exact Hebrew message with isolated Latin names and no emoji', () => {
    const message = buildOrderMessage(
      [
        { name: 'Macodes Petola', quantity: 2, unitPrice: 80 },
        { name: 'טחב', quantity: 1, unitPrice: 30 },
      ],
      190,
    );
    expect(message).toBe(
      [
        'שלום, אשמח להזמין:',
        `• ${FSI}Macodes Petola${PDI} × 2 = ₪160`,
        `• ${FSI}טחב${PDI} × 1 = ₪30`,
        'סה״כ: ₪190',
      ].join('\n'),
    );
    expect(message).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('builds a wa.me link with the encoded message', () => {
    const url = whatsappOrderUrl('972525381565', 'שלום');
    expect(url.startsWith('https://wa.me/972525381565?text=')).toBe(true);
    expect(decodeURIComponent(url.split('text=')[1] ?? '')).toBe('שלום');
  });
});
