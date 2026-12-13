import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import type { SiteContent } from '@/core/content/SiteContent';
import { decodeSiteContent } from '@/core/content/SiteContent';
import { AboutScreen } from '@/feature/about/presentation/AboutScreen';

const BUCKET = 'orstinyverse.firebasestorage.app';
const WA = 'https://wa.me/972525381565?text=hi';

function content(overrides: Partial<SiteContent> = {}): SiteContent {
  return {
    ...decodeSiteContent({
      whatsappUrl: WA,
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
    const list = screen.getByRole('list', { name: 'גלריית תמונות' });
    expect(list.querySelectorAll('img')).toHaveLength(3);
    expect(list.querySelector('img')).toHaveAttribute(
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
    ).toHaveAttribute('href', WA);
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

  it('moves the active photo with the arrows and tilts the side cards toward the centre', () => {
    render(<AboutScreen content={content()} bucket={BUCKET} />);
    const items = () =>
      Array.from(document.querySelectorAll<HTMLElement>('li[data-offset]'));
    expect(items()[0]).toHaveAttribute('data-offset', '0');
    expect(items()[1]?.style.transform).toContain('rotateY(28deg)');
    fireEvent.click(screen.getByRole('button', { name: 'התמונה הבאה' }));
    return waitFor(() =>
      expect(items()[1]).toHaveAttribute('data-offset', '0'),
    );
  });
});
