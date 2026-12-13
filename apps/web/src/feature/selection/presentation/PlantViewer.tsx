'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Dialog } from '@/core/designsystem/Dialog';
import type { SelectionLine } from '../domain/selection';
import styles from './selection.module.css';

/**
 * Viewer for a chosen plant, opened from the bottom bar: its photos, name and description.
 * No price here. Opening it from a catalog card uses the plain Lightbox instead.
 */
export function PlantViewer({
  line,
  onClose,
}: {
  line: SelectionLine | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={line !== null}
      title={line?.name ?? ''}
      onClose={onClose}
      blur
      showClose
    >
      {line ? <PlantViewerBody key={line.plantId} line={line} /> : null}
    </Dialog>
  );
}

function PlantViewerBody({ line }: { line: SelectionLine }) {
  const photos =
    line.images.length > 0 ? line.images : line.imageUrl ? [line.imageUrl] : [];
  const count = photos.length;
  const [photo, setPhoto] = useState(0);
  const current = Math.min(photo, Math.max(count - 1, 0));
  const src = photos[current];
  const photoLabel = line.imageLabels?.[current] ?? '';
  const swipeStart = useRef<number | null>(null);

  function turn(step: 1 | -1) {
    setPhoto((current + step + count) % count);
  }

  // Finger or mouse: a right drag shows the next photo, as on the catalog and the enlarged view.
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    swipeStart.current = event.clientX;
  }

  // Captures the pointer only after a real move, so the dots and taps keep their clicks.
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (swipeStart.current === null) return;
    if (Math.abs(event.clientX - swipeStart.current) > 8)
      event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (start === null || count < 2) return;
    const dx = event.clientX - start;
    if (Math.abs(dx) > 40) turn(dx > 0 ? 1 : -1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (count < 2) return;
    if (event.key === 'ArrowRight') turn(-1);
    else if (event.key === 'ArrowLeft') turn(1);
    else return;
    event.preventDefault();
  }

  return (
    <div className={styles.pviewer}>
      <div
        className={styles.pphoto}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        onKeyDown={onKeyDown}
      >
        {src ? (
          // Storage photo; next/image would need a loader config for these URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={line.name}
            className={styles.pimg}
            draggable={false}
          />
        ) : null}
        {photoLabel ? (
          // The label of the photo on show, centred at the bottom above the dots.
          <div className={styles.pimageLabelRow} key={current}>
            <span className={styles.pimageLabel}>{photoLabel}</span>
          </div>
        ) : null}
        {count > 1 ? (
          <>
            <div className={styles.pdots} role="group" aria-label="בחירת תמונה">
              {photos.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={i === current ? styles.pdotOn : styles.pdot}
                  aria-label={`תמונה ${i + 1}`}
                  aria-current={i === current ? 'true' : undefined}
                  onClick={() => setPhoto(i)}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
      {line.description ? (
        <p className={styles.pdesc}>{line.description}</p>
      ) : null}
    </div>
  );
}
