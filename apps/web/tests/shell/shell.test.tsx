import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shop } from '@/core/config/shop';
import { decodeSiteContent } from '@/core/content/SiteContent';
import { isActivePath, SiteNav } from '@/feature/shell/presentation/SiteNav';
import { WhatsAppFab } from '@/feature/shell/presentation/WhatsAppFab';

const pathname = vi.hoisted(() => ({ value: '/about' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

const WA = 'https://wa.me/972525381565?text=hi';
let siteState:
  | { status: 'loading' }
  | { status: 'ready'; content: ReturnType<typeof decodeSiteContent> } = {
  status: 'loading',
};
vi.mock('@/core/content/useSiteContent', () => ({
  useSiteContent: () => siteState,
}));

describe('SiteNav', () => {
  beforeEach(() => {
    pathname.value = '/about';
  });

  it('lists the three sections in order', () => {
    render(<SiteNav />);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'אודות',
      'הקטלוג',
      'איסוף',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/about',
      '/catalog',
      '/pickup',
    ]);
  });

  it('marks only the current page with aria-current', () => {
    pathname.value = '/pickup';
    render(<SiteNav />);
    expect(screen.getByRole('link', { name: 'איסוף' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'אודות' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('keeps the catalog active on a plant detail path', () => {
    pathname.value = '/catalog/macodes-petola-2';
    render(<SiteNav />);
    expect(screen.getByRole('link', { name: 'הקטלוג' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('does not match a different section that shares a prefix', () => {
    expect(isActivePath('/catalogue', '/catalog')).toBe(false);
    expect(isActivePath('/catalog', '/catalog')).toBe(true);
  });
});

describe('WhatsAppFab', () => {
  it('links to the shared WhatsApp URL from the site settings, in a new tab', () => {
    siteState = {
      status: 'ready',
      content: decodeSiteContent({ whatsappUrl: WA }),
    };
    render(<WhatsAppFab />);
    const link = screen.getByRole('link', { name: 'שליחת הודעה בוואטסאפ' });
    expect(link).toHaveAttribute('href', WA);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders nothing when the shared link is empty or not loaded yet', () => {
    siteState = {
      status: 'ready',
      content: decodeSiteContent({ whatsappUrl: '' }),
    };
    const { container, unmount } = render(<WhatsAppFab />);
    expect(container).toBeEmptyDOMElement();
    unmount();
    siteState = { status: 'loading' };
    const again = render(<WhatsAppFab />);
    expect(again.container).toBeEmptyDOMElement();
  });
});

describe('shop config', () => {
  it('keeps the store number used for order messages', () => {
    expect(shop.whatsappNumber).toBe('972525381565');
  });
});
