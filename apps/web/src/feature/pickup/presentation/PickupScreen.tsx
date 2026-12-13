'use client';

import { useEffect, useState } from 'react';
import { shop } from '@/core/config/shop';
import type {
  PickupContent,
  PickupItem,
  PickupRepository,
} from '../domain/PickupContent';
import styles from './pickup.module.css';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; content: PickupContent };

/** Pickup page. Options and tips come from the site settings. */
export function PickupScreen({ repository }: { repository: PickupRepository }) {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    repository
      .load()
      .then((content) => {
        if (!cancelled) setState({ status: 'ready', content });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  if (state.status === 'loading') return <p>טוען…</p>;
  if (state.status === 'error')
    return <p>לא הצלחנו לטעון את העמוד. נסו שוב מאוחר יותר.</p>;

  const { options, goodToKnow } = state.content;
  return (
    <div className={styles.page}>
      <h1>איסוף</h1>
      {options.length > 0 ? (
        <Group title="אפשרויות איסוף" items={options} />
      ) : null}
      {goodToKnow.length > 0 ? (
        <Group title="טוב לדעת" items={goodToKnow} />
      ) : null}
      {shop.whatsappUrl ? (
        <a
          className={styles.callLink}
          href={shop.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          שאלות? דברו איתי בוואטסאפ
        </a>
      ) : null}
    </div>
  );
}

function Group({
  title,
  items,
}: {
  title: string;
  items: readonly PickupItem[];
}) {
  return (
    <section className={styles.group}>
      <h2>{title}</h2>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.title} className={styles.item}>
            <span className={styles.icon} aria-hidden="true">
              {item.icon}
            </span>
            <span className={styles.text}>
              <strong>{item.title}</strong>
              {item.subtitle ? (
                <span className={styles.sub}>{item.subtitle}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
