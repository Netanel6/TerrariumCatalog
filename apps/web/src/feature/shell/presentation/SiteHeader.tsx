import Link from 'next/link';
import { product } from '@/core/config/product';
import { SiteNav } from './SiteNav';
import styles from './shell.module.css';

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/about" className={styles.brand}>
        {product.name}
      </Link>
      <SiteNav />
    </header>
  );
}
