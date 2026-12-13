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
});
