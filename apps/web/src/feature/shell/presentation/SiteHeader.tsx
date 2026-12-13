import Link from 'next/link';
import type { ReactNode } from 'react';
import { product } from '@/core/config/product';
import { SiteNav } from './SiteNav';
import styles from './shell.module.css';

/** `backdrop` is drawn behind the header content, for example the vines from the layout. */
export function SiteHeader({ backdrop }: { backdrop?: ReactNode }) {
  return (
    <>
      <header className={styles.header}>
        {backdrop}
        <Link href="/about" className={styles.brand} aria-label={product.name}>
          {/* The logo carries the shop name. The soft fade behind it keeps it readable over the vines. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className={styles.logo} />
        </Link>
      </header>
      {/* A sibling of the header, not a child: a sticky element can only stick inside its parent,
          and the parent here is the whole page, so the menu stays at the top while the logo scrolls away. */}
      <SiteNav />
    </>
  );
}
