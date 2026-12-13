'use client';

import type { PickupItem, SiteContent } from '@/core/content/SiteContent';
import styles from './pickup.module.css';

const ICON_PATHS: Record<string, string> = {
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z',
  box: 'M6 3h12v14H6zM6 11h12M9 17l-2 4M15 17l2 4',
  calendar: 'M3 5h18v16H3zM16 3v4M8 3v4M3 10h18',
  photo: 'M3 5h18v14H3zM9 10a2 2 0 1 0 0.01 0M21 17l-5-5-8 8',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
};

/** Pickup page. Every piece of text and every item comes from the site settings. */
export function PickupScreen({ content }: { content: SiteContent }) {
  const options = content.pickupOptions;
  const goodToKnow = content.goodToKnow;
  return (
    <div className={styles.page}>
      {content.pickupTitle ? <h1>{content.pickupTitle}</h1> : null}
      {options.length > 0 ? (
        <Group title={content.pickupOptionsTitle} items={options} />
      ) : null}
      {goodToKnow.length > 0 ? (
        <Group title={content.goodToKnowTitle} items={goodToKnow} />
      ) : null}
      {content.whatsappUrl && content.pickupCallButton ? (
        <div className={styles.callRow}>
          <a
            className={styles.callLink}
            href={content.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {content.pickupCallButton}
          </a>
        </div>
      ) : null}
    </div>
  );
}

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
      {title ? <h2>{title}</h2> : null}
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
