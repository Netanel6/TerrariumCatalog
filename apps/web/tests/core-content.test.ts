import { describe, expect, it } from 'vitest';
import { decodeSiteContent } from '@/core/content/SiteContent';

describe('decodeSiteContent', () => {
  it('reads text and items, and drops items without a title', () => {
    const site = decodeSiteContent({
      whatsappPhoneNumber: ' 052-538-1565 ',
      pickupOptions: [
        { title: 'א', subtitle: 'ב', icon: 'pin' },
        { subtitle: 'no title' },
        'nope',
      ],
      heroImagePaths: ['a.jpg', '', 3],
    });
    expect(site.whatsappUrl).toBe('https://wa.me/972525381565');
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

  it('builds every WhatsApp link from the phone field and ignores an old whatsappUrl', () => {
    expect(
      decodeSiteContent({ whatsappPhoneNumber: '0525381565' }).whatsappUrl,
    ).toBe('https://wa.me/972525381565');
    expect(
      decodeSiteContent({ whatsappPhoneNumber: '+972 52-538-1565' })
        .whatsappUrl,
    ).toBe('https://wa.me/972525381565');
    expect(
      decodeSiteContent({ whatsappUrl: 'https://wa.me/1?text=x' }).whatsappUrl,
    ).toBe('');
  });

  it('adds the prefilled text from whatsappGreeting, with the number from the phone field', () => {
    const site = decodeSiteContent({
      whatsappPhoneNumber: '0525381565',
      whatsappGreeting: 'שלום, אשמח לשמוע עוד',
    });
    expect(site.whatsappUrl).toBe(
      'https://wa.me/972525381565?text=' +
        encodeURIComponent('שלום, אשמח לשמוע עוד'),
    );
  });

  it('keeps the order greeting and catalog text, empty when missing', () => {
    const site = decodeSiteContent({
      orderGreeting: '  שלום  ',
      catalogTitle: 'הקטלוג',
      catalogIntro: 'סמנו',
    });
    expect(site.orderGreeting).toBe('שלום');
    expect(site.catalogTitle).toBe('הקטלוג');
    expect(decodeSiteContent({}).orderGreeting).toBe('');
  });
});
