import type { ButtonHTMLAttributes } from 'react';
import styles from './primitives.module.css';

/** Icon-only button. The accessible name is required, so no control ships unlabelled. */
export function IconButton({
  label,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`${styles.iconButton} ${className}`}
      {...props}
    />
  );
}
