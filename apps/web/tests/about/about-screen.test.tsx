import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import type { SiteContent } from '@/core/content/SiteContent';
import { decodeSiteContent } from '@/core/content/SiteContent';
import { AboutScreen } from '@/feature/about/presentation/AboutScreen';

const BUCKET = 'fixture-project.firebasestorage.app';
const WA_PHONE = '0525381565';
const WA_GREETING = 'שלום, אשמח לשמוע עוד';
const WA_LINK = `https://wa.me/972525381565?text=${encodeURIComponent(WA_GREETING)}`;

function content(overrides: Partial<SiteContent> = {}): SiteContent {
  return {
    ...decodeSiteContent({
      whatsappPhoneNumber: WA_PHONE,
      whatsappGreeting: WA_GREETING,
      heroImagePaths: ['a.jpg', 'b.jpg', 'c.jpg'],
    }),
    ...overrides,
  };
}

describe('AboutScreen', () => {
  beforeAll(() => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });

  it('shows the gallery from the stored paths', () => {
    render(<AboutScreen content={content()} bucket={BUCKET} />);
    const slots = document.querySelectorAll('button[data-pos]');
    expect(slots).toHaveLength(7);
    expect(slots[0]?.querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent('a.jpg')),
    );
  });

  it('shows the bio and the call texts only when they are set', () => {
    const { rerender } = render(
      <AboutScreen content={content({ aboutText: '' })} bucket={BUCKET} />,
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    rerender(
      <AboutScreen
        content={content({
          aboutText: 'שלום, אני אור.',
          aboutCallText: 'רוצים להתייעץ?',
          aboutCallButton: 'דברו איתי בוואטסאפ',
        })}
        bucket={BUCKET}
      />,
    );
    expect(screen.getByText('שלום, אני אור.')).toBeInTheDocument();
    expect(screen.getByText('רוצים להתייעץ?')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'דברו איתי בוואטסאפ' }),
    ).toHaveAttribute('href', WA_LINK);
  });

  it('hides the call link when the shared WhatsApp link is empty', () => {
    render(
      <AboutScreen
        content={content({
          whatsappUrl: '',
          aboutCallButton: 'דברו איתי בוואטסאפ',
        })}
        bucket={BUCKET}
      />,
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows seven slots, fading the far ones, and opens only the front photo', () => {
    render(<AboutScreen content={content()} bucket={BUCKET} />);
    const pos = () =>
      Array.from(
        document.querySelectorAll<HTMLElement>('button[data-pos]'),
      ).map((el) => el.dataset.pos);
    expect(pos()).toEqual(['c0', 'c1', 'c2', 'hidr', 'hidl', 'cm2', 'cm1']);
    // A side card is not tappable, so the ring stays put.
    expect(document.querySelector('[data-pos="c1"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'תמונה 1 מתוך 7' }));
    expect(pos()).toEqual(['c0', 'c1', 'c2', 'hidr', 'hidl', 'cm2', 'cm1']);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows the catalog button from the settings', () => {
    render(
      <AboutScreen
        content={content({ aboutCatalogButton: 'לקטלוג הצמחים' })}
        bucket={BUCKET}
      />,
    );
    expect(screen.getByRole('link', { name: 'לקטלוג הצמחים' })).toHaveAttribute(
      'href',
      '/catalog',
    );
  });
});
