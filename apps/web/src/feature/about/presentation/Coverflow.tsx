'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/core/motion/useReducedMotion';
import styles from './about.module.css';

const INTERVAL_MS = 5000;

export type CoverflowPhoto = Readonly<{ url: string; alt: string }>;

/**
 * Three-card coverflow: the active photo in front, neighbours tilted to the sides.
 * Autoplays; pauses on hover or focus, when the tab is hidden, and with reduced motion.
 */
export function Coverflow({ photos }: { photos: readonly CoverflowPhoto[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const count = photos.length;

  useEffect(() => {
    if (count < 2 || paused || reduced) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, reduced]);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (count === 0) return null;

  const move = (step: number) => setIndex((i) => (i + step + count) % count);

  return (
    <div
      className={styles.coverflow}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(document.hidden)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(document.hidden)}
    >
      <ul className={styles.stage} aria-label="גלריית תמונות">
        {photos.map((photo, i) => {
          // Signed distance from the active photo, wrapped so the ring stays continuous.
          let offset = i - index;
          if (offset > count / 2) offset -= count;
          if (offset < -count / 2) offset += count;
          const visible = Math.abs(offset) <= 1;
          return (
            <li
              key={photo.url}
              className={styles.card}
              data-offset={offset}
              aria-hidden={visible ? undefined : true}
              style={{
                transform: `translateX(${offset * 62}%) scale(${offset === 0 ? 1 : 0.8}) rotateY(${offset * -28}deg)`,
                zIndex: 10 - Math.abs(offset),
                opacity: visible ? (offset === 0 ? 1 : 0.7) : 0,
                transition: reduced ? 'none' : undefined,
              }}
            >
              {/* Storage photo; next/image would need a loader config for these URLs. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt={photo.alt} className={styles.photo} />
            </li>
          );
        })}
      </ul>
      {count > 1 ? (
        <div className={styles.arrows}>
          <button
            type="button"
            className={styles.arrow}
            aria-label="התמונה הקודמת"
            onClick={() => move(-1)}
          >
            ›
          </button>
          <button
            type="button"
            className={styles.arrow}
            aria-label="התמונה הבאה"
            onClick={() => move(1)}
          >
            ‹
          </button>
        </div>
      ) : null}
    </div>
  );
}
