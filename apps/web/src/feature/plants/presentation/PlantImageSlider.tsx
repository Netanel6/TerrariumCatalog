'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/core/motion/useReducedMotion';
import styles from './plants.module.css';

export type SliderImage = Readonly<{
  url: string;
  alt: string;
  label?: string;
}>;

const AUTO_MS = 3500;
const SWIPE_PX = 40;

/**
 * Card image slider. Switches on its own every few seconds, and by swipe or dots.
 * Auto-switch pauses on hover or focus, when the tab is hidden, and under reduced motion.
 */
export function PlantImageSlider({
  images,
  name,
  onOpen,
}: {
  images: readonly SliderImage[];
  name: string;
  /** Called with the current photo index when the visitor taps it (not after a swipe). */
  onOpen?: (index: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reducedMotion = useReducedMotion();
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);
  const count = images.length;

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (count < 2 || reducedMotion || hovered || focused || hidden) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % count),
      AUTO_MS,
    );
    return () => window.clearInterval(timer);
  }, [count, reducedMotion, hovered, focused, hidden]);

  if (count === 0) {
    return (
      <div className={styles.photo} role="img" aria-label={name}>
        <span className={styles.photoLabel}>{name}</span>
      </div>
    );
  }

  const current = images[index] ?? images[0]!;
  return (
    <div
      className={styles.slider}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPointerDown={(e) => {
        startX.current = e.clientX;
        swiped.current = false;
      }}
      onPointerUp={(e) => {
        if (startX.current === null || count < 2) return;
        const delta = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(delta) > SWIPE_PX) {
          swiped.current = true;
          setIndex((i) => (i + (delta < 0 ? 1 : -1) + count) % count);
        }
      }}
    >
      <button
        type="button"
        className={styles.sliderButton}
        aria-label={`הגדל את התמונה: ${current.alt}`}
        onClick={() => {
          if (swiped.current) {
            swiped.current = false;
            return;
          }
          onOpen?.(index);
        }}
      >
        {/* Photos stack on the same spot and cross-fade; the one on show is opaque. */}
        {images.map((image, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={image.url}
            className={`${styles.sliderImage} ${i === index ? styles.sliderImageOn : ''}`}
            src={image.url}
            alt=""
            aria-hidden={i === index ? undefined : true}
            draggable={false}
          />
        ))}
      </button>
      {count > 1 ? (
        <div className={styles.dots} role="group" aria-label="בחירת תמונה">
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              className={`${styles.dot} ${i === index ? styles.dotOn : ''}`}
              aria-label={`תמונה ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      ) : null}
      {current.label ? (
        // The label belongs to the photo on show, so it changes with the photo.
        <div className={styles.imageLabelRow} key={index}>
          <span className={styles.imageLabel}>{current.label}</span>
        </div>
      ) : null}
    </div>
  );
}
