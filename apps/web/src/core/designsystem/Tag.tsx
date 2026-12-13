import type { ReactNode } from 'react';
import styles from './primitives.module.css';

export type TagTone = 'available' | 'unavailable' | 'sale';

const toneClass: Record<TagTone, string | undefined> = {
  available: styles.tagAvailable,
  unavailable: styles.tagUnavailable,
  sale: styles.tagSale,
};

export function Tag({
  tone,
  children,
}: {
  tone: TagTone;
  children: ReactNode;
}) {
  return (
    <span className={`${styles.tag} ${toneClass[tone] ?? ''}`} data-tone={tone}>
      {children}
    </span>
  );
}
