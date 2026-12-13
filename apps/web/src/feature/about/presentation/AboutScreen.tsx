'use client';

import type { SiteContent } from '@/core/content/SiteContent';
import { Coverflow, type CoverflowPhoto } from './Coverflow';
import styles from './about.module.css';

/** About page. Everything except the fixed heading comes from the site settings. */
export function AboutScreen({
  content,
  bucket,
}: {
  content: SiteContent;
  bucket: string;
}) {
  const photos: CoverflowPhoto[] = content.aboutPhotoPaths.map((path) => ({
    url: `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`,
    alt: '',
  }));
  const showCall = content.whatsappUrl && content.aboutCallButton;

  return (
    <div className={styles.page}>
      <h1>אודות</h1>
      {photos.length > 0 ? <Coverflow photos={photos} /> : null}
      {content.aboutText ? (
        <p className={styles.bio}>{content.aboutText}</p>
      ) : null}
      {showCall ? (
        <div className={styles.callout}>
          {content.aboutCallText ? <p>{content.aboutCallText}</p> : null}
          <a
            className={styles.callLink}
            href={content.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {content.aboutCallButton}
          </a>
        </div>
      ) : null}
    </div>
  );
}
