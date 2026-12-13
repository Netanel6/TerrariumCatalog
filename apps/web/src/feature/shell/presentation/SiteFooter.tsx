import { product } from '@/core/config/product';
import { BackToTop } from './BackToTop';
import styles from './shell.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <span>{product.name}</span>
      <BackToTop />
    </footer>
  );
}
