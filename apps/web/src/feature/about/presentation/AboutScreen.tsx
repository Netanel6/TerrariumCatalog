'use client';

import { useEffect, useState } from 'react';
import { shop } from '@/core/config/shop';
import type { AboutContent, AboutRepository } from '../domain/AboutContent';
import { Coverflow, type CoverflowPhoto } from './Coverflow';
import styles from './about.module.css';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; content: AboutContent };

/** About page. The repository and bucket are passed in by the route. */
export function AboutScreen({
  repository,
  bucket,
}: {
  repository: AboutRepository;
  bucket: string;
}) {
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

  const { content } = state;
  const photos: CoverflowPhoto[] = content.photoPaths.map((path) => ({
    url: `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`,
    alt: '',
  }));

  return (
    <div className={styles.page}>
      <h1>אודות</h1>
      {photos.length > 0 ? <Coverflow photos={photos} /> : null}
      {content.bio ? <p className={styles.bio}>{content.bio}</p> : null}
      {shop.whatsappUrl ? (
        <div className={styles.callout}>
          <p>ראיתם צמח שמעניין אתכם? רוצים להתייעץ?</p>
          <a
            className={styles.callLink}
            href={shop.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            דברו איתי בוואטסאפ
          </a>
        </div>
      ) : null}
    </div>
  );
}
