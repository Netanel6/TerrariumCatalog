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

const ICON_PATHS: Record<string, string> = {
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z',
  box: 'M6 3h12v14H6zM6 11h12M9 17l-2 4M15 17l2 4',
  calendar: 'M3 5h18v16H3zM16 3v4M8 3v4M3 10h18',
  photo: 'M3 5h18v14H3zM9 10a2 2 0 1 0 0.01 0M21 17l-5-5-8 8',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
};

/** Draws the icon for a settings key. The drawings live in code; the settings only name them. */
function PickupIcon({ name }: { name: string }) {
  const d = ICON_PATHS[name];
  if (!d) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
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
              <PickupIcon name={item.icon} />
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
