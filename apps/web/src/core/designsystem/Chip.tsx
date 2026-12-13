import type { ButtonHTMLAttributes } from 'react';
import styles from './primitives.module.css';

export function Chip({
  selected = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`${styles.chip} ${selected ? styles.chipSelected : ''} ${className}`}
      {...props}
    />
  );
}
