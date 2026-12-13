import { product } from '@/core/config/product';
import styles from './shell.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <span>{product.name}</span>
      <a href="#main">חזרה למעלה ↑</a>
    </footer>
  );
}
