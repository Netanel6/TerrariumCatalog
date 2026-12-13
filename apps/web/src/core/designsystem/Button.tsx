import type { ButtonHTMLAttributes } from 'react';
import styles from './primitives.module.css';

export type ButtonVariant = 'primary' | 'ghost';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const variantClass = variant === 'ghost' ? styles.ghost : styles.primary;
  return (
    <button
      type="button"
      className={`${styles.button} ${variantClass} ${className}`}
      {...props}
    />
  );
}
