import Link from 'next/link';
import type { ReactNode } from 'react';
import { product } from '@/core/config/product';
import { SiteNav } from './SiteNav';
import styles from './shell.module.css';

/** `backdrop` is drawn behind the header content, for example the vines from the layout. */
export function SiteHeader({ backdrop }: { backdrop?: ReactNode }) {
  return (
    <header className={styles.header}>
      {backdrop}
      <Link href="/about" className={styles.brand}>
        {product.name}
      </Link>
      <SiteNav />
    </header>
  );
}
