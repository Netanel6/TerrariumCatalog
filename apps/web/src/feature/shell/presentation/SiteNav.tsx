'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './shell.module.css';

export const navItems = [
  { href: '/about', label: 'אודות' },
  { href: '/catalog', label: 'הקטלוג' },
  { href: '/pickup', label: 'איסוף' },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="ראשי" className={styles.nav}>
      {navItems.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`${styles.navLink} ${active ? styles.navActive : ''}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
