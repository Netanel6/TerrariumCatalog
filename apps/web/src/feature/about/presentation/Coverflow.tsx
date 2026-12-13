'use client';

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Lightbox } from '@/core/media/Lightbox';
import { useReducedMotion } from '@/core/motion/useReducedMotion';
import styles from './about.module.css';

/** Ported from the mockup: seven slots on a ring, autoplay every 3.5 s (turning the opposite way to the mockup), swipe threshold 40 px. */
const SLOTS = 7;
const INTERVAL_MS = 3500;
const SWIPE_PX = 40;

export type CoverflowPhoto = Readonly<{ url: string; alt: string }>;

/** Position class for a slot, given its signed distance from the front slot (-3..3). */
function positionOf(distance: number): string {
  if (distance === 0) return 'c0';
  if (Math.abs(distance) > 2) return distance > 0 ? 'hidr' : 'hidl';
  return distance > 0 ? `c${distance}` : `cm${-distance}`;
}

/**
 * Coverflow gallery: the front photo is large, its neighbours tilt away, and cards beyond
 * the visible ones fade out and in as the ring turns. Pauses on hover, when the tab is hidden,
 * and with reduced motion (no autoplay).
 */
export function Coverflow({ photos }: { photos: readonly CoverflowPhoto[] }) {
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();
  const count = photos.length;
  // Where a finger or mouse went down. A ref, so a quick drag is not lost to a stale render.
  const swipeStart = useRef<number | null>(null);
  // Index of the photo open in the enlarged view, or null when closed.
  const [viewing, setViewing] = useState<number | null>(null);

  // The ring holds still while an enlarged photo is open, so it comes back on the same card.
  const viewingOpen = viewing !== null;
  useEffect(() => {
    if (count < 2 || paused || reduced || viewingOpen) return;
    const timer = window.setInterval(() => {
      setFront((f) => (f - 1 + SLOTS) % SLOTS);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, reduced, viewingOpen]);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (count === 0) return null;

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    swipeStart.current = event.clientX;
  }

  // Captures the pointer only once it has really moved, so a tap still reaches the card's click.
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (swipeStart.current === null) return;
    if (Math.abs(event.clientX - swipeStart.current) > 8)
      event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (start === null) return;
    const dx = event.clientX - start;
    if (Math.abs(dx) > SWIPE_PX) turn(dx > 0 ? -1 : 1);
  }

  /** Moves the ring one card: swipe right and ArrowRight turn it the same way. */
  function turn(step: 1 | -1) {
    setFront((f) => (f + step + SLOTS) % SLOTS);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowRight') turn(-1);
    else if (event.key === 'ArrowLeft') turn(1);
    else return;
    event.preventDefault();
  }

  const lightboxImages = photos.map((photo) => ({
    url: photo.url,
    alt: photo.alt,
  }));

  return (
    <>
      <div
        className={styles.gal}
        data-motion={reduced ? 'reduced' : 'full'}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(document.hidden)}
        // Keyboard focus pauses the ring. Focus handed back after a mouse or touch close does not,
        // or the ring would stay still until the next blur.
        onFocus={(event) => {
          if (event.target.matches(':focus-visible')) setPaused(true);
        }}
        onBlur={() => setPaused(document.hidden)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        onKeyDown={onKeyDown}
      >
        {Array.from({ length: SLOTS }, (_, slot) => {
          // Signed distance from the front slot, wrapped to -3..3 so the ring is continuous.
          let distance = (slot - front + SLOTS) % SLOTS;
          if (distance > SLOTS / 2) distance -= SLOTS;
          const pos = positionOf(distance);
          // Only the card in the middle is reachable; the others are decoration.
          const hidden = distance !== 0;
          const photo = photos[slot % count];
          if (!photo) return null;
          return (
            <button
              key={slot}
              type="button"
              className={`${styles.slot} ${styles[pos] ?? ''}`}
              data-pos={pos}
              tabIndex={hidden ? -1 : 0}
              aria-hidden={hidden ? true : undefined}
              aria-label={`תמונה ${slot + 1} מתוך ${SLOTS}`}
              onClick={() => {
                // Only the front photo is tappable, and it opens enlarged.
                if (pos === 'c0') setViewing(slot % count);
              }}
            >
              {/* Storage photo; next/image would need a loader config for these URLs. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt={photo.alt} draggable={false} />
            </button>
          );
        })}
      </div>
      <Lightbox
        images={lightboxImages}
        index={viewing}
        onIndexChange={setViewing}
        onClose={() => setViewing(null)}
      />
    </>
  );
}
