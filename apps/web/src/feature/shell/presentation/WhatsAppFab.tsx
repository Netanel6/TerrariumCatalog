'use client';

import { useSiteContent } from '@/core/content/useSiteContent';
import styles from './shell.module.css';

/** Floating WhatsApp button. Shows only when the shared WhatsApp link is set in the site settings. */
export function WhatsAppFab() {
  const site = useSiteContent();
  const href = site.status === 'ready' ? site.content.whatsappUrl : '';
  if (!href) return null;
  return (
    <a
      className={styles.fab}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="שליחת הודעה בוואטסאפ"
    >
      <svg
        viewBox="0 0 24 24"
        width="28"
        height="28"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2-5.2A8.5 8.5 0 1 1 21 11.5z" />
      </svg>
    </a>
  );
}
