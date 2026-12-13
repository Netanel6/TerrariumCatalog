import { describe, expect, it } from 'vitest';
import { whatsappOrderUrl } from '@/feature/selection/domain/order-message';

describe('whatsappOrderUrl', () => {
  it('replaces the generic prefilled text with the order message', () => {
    const generic = 'https://wa.me/972500000000?text=%D7%A9%D7%9C%D7%95%D7%9D';
    const message = 'שלום\nLabisia x2\nסה״כ: ₪80';
    const url = new URL(whatsappOrderUrl(generic, message));
    expect(url.origin + url.pathname).toBe('https://wa.me/972500000000');
    expect(url.searchParams.get('text')).toBe(message);
    expect(url.searchParams.getAll('text')).toHaveLength(1);
  });
});
