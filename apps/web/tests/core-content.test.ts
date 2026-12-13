import { describe, expect, it } from 'vitest';
import { decodeSiteContent } from '@/core/content/SiteContent';

describe('decodeSiteContent', () => {
  it('reads text and items, and drops items without a title', () => {
    const site = decodeSiteContent({
      whatsappUrl: '  https://wa.me/1  ',
      pickupOptions: [
        { title: 'א', subtitle: 'ב', icon: 'pin' },
        { subtitle: 'no title' },
        'nope',
      ],
      heroImagePaths: ['a.jpg', '', 3],
    });
    expect(site.whatsappUrl).toBe('https://wa.me/1');
    expect(site.pickupOptions).toEqual([
      { title: 'א', subtitle: 'ב', icon: 'pin' },
    ]);
    expect(site.aboutPhotoPaths).toEqual(['a.jpg']);
  });

  it('treats missing or wrong-typed fields as empty', () => {
    const site = decodeSiteContent({ aboutText: 42, goodToKnow: 'x' });
    expect(site.aboutText).toBe('');
    expect(site.goodToKnow).toEqual([]);
    expect(site.whatsappUrl).toBe('');
  });

  it('turns the local shop number into international digits, and keeps catalog text', () => {
    const site = decodeSiteContent({
      whatsappPhoneNumber: '052-538-1565',
      catalogTitle: 'הקטלוג',
      catalogIntro: 'סמנו',
    });
    expect(site.whatsappPhone).toBe('972525381565');
    expect(site.catalogTitle).toBe('הקטלוג');
    expect(decodeSiteContent({}).whatsappPhone).toBe('');
  });
});
