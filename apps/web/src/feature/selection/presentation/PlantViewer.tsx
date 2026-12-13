'use client';

import { useState } from 'react';
import { Dialog } from '@/core/designsystem/Dialog';
import { IconButton } from '@/core/designsystem/IconButton';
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

  return (
    <div className={styles.pviewer}>
      <div className={styles.pphoto}>
        {src ? (
          // Storage photo; next/image would need a loader config for these URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={line.name} className={styles.pimg} />
        ) : null}
        {photoLabel ? (
          // The label of the photo on show, centred at the bottom above the dots.
          <div className={styles.pimageLabelRow} key={current}>
            <span className={styles.pimageLabel}>{photoLabel}</span>
          </div>
        ) : null}
        {count > 1 ? (
          <>
            <IconButton
              label="התמונה הקודמת"
              onClick={() => setPhoto((current - 1 + count) % count)}
            >
              ›
            </IconButton>
            <IconButton
              label="התמונה הבאה"
              onClick={() => setPhoto((current + 1) % count)}
            >
              ‹
            </IconButton>
            <div className={styles.pdots} aria-hidden="true">
              {photos.map((_, i) => (
                <span
                  key={i}
                  className={i === current ? styles.pdotOn : styles.pdot}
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
