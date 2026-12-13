import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shop } from '@/core/config/shop';
import { isActivePath, SiteNav } from '@/feature/shell/presentation/SiteNav';
import { WhatsAppFab } from '@/feature/shell/presentation/WhatsAppFab';

const pathname = vi.hoisted(() => ({ value: '/about' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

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
  it('links to the shared WhatsApp URL in a new tab', () => {
    render(<WhatsAppFab href={shop.whatsappUrl} />);
    const link = screen.getByRole('link', { name: 'שליחת הודעה בוואטסאפ' });
    expect(link).toHaveAttribute('href', shop.whatsappUrl);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders nothing when the link is empty', () => {
    const { container } = render(<WhatsAppFab href="" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('shop config', () => {
  it('points at the store number with a Hebrew greeting', () => {
    expect(shop.whatsappUrl).toMatch(/^https:\/\/wa\.me\/972525381565\?text=/);
    expect(decodeURIComponent(shop.whatsappUrl.split('text=')[1] ?? '')).toBe(
      'שלום, אשמח לשמוע עוד',
    );
  });
});
