'use client';

import { useEffect, useState, type RefObject } from 'react';
import { REGROW_MS, RETRACT_DISTANCE, regrowValue } from '../domain/vine-model';

export type VineMotion = Readonly<{ progress: number; bloom: boolean }>;

/**
 * Retraction driven by one scroll source. Scroll events are coalesced to one frame,
 * and state changes at most once per frame. Regrowth runs when the page returns to the top,
 * and flowers bloom only at the end of a regrowth.
 * Paused while the header is off screen. Reduced motion keeps the vines still.
 */
export function useVineProgress(
  targetRef: RefObject<Element | null>,
  reducedMotion: boolean,
): VineMotion {
  const [motion, setMotion] = useState<VineMotion>({
    progress: 0,
    bloom: false,
  });

  useEffect(() => {
    if (reducedMotion) return;
    const target = targetRef.current;
    if (!target) return;

    let held = 0;
    let visible = true;
    let scheduled = false;
    let regrowFrame: number | null = null;
    let regrowStart = 0;
    let regrowFrom = 0;
    let lastProgress = -1;

    const publish = (progress: number, bloom: boolean) => {
      if (progress === lastProgress && !bloom) return;
      lastProgress = progress;
      setMotion({ progress, bloom });
    };

    const stopRegrow = () => {
      if (regrowFrame !== null) cancelAnimationFrame(regrowFrame);
      regrowFrame = null;
    };

    const regrow = (now: number) => {
      const elapsed = now - regrowStart;
      held = regrowValue(regrowFrom, elapsed, REGROW_MS);
      if (elapsed >= REGROW_MS) {
        held = 0;
        regrowFrame = null;
        publish(0, true);
        return;
      }
      publish(held, false);
      regrowFrame = requestAnimationFrame(regrow);
    };

    const frame = () => {
      scheduled = false;
      if (!visible) return;
      const y = window.scrollY;
      const current = Math.min(1, y / RETRACT_DISTANCE);
      if (current > 0) {
        stopRegrow();
        held = Math.max(held, current);
        publish(held, false);
      } else if (held > 0 && regrowFrame === null) {
        regrowFrom = held;
        regrowStart = performance.now();
        regrowFrame = requestAnimationFrame(regrow);
      }
    };

    const onScroll = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(frame);
    };

    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? true;
            if (visible) onScroll();
          })
        : null;
    observer?.observe(target);

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer?.disconnect();
      stopRegrow();
    };
  }, [targetRef, reducedMotion]);

  return reducedMotion ? { progress: 0, bloom: false } : motion;
}
