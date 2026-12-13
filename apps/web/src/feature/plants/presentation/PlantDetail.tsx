'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import { IconButton } from '@/core/designsystem/IconButton';
import { Price } from '@/core/designsystem/Price';
import { Lightbox } from '@/core/media/Lightbox';
import type { Plant } from '../domain/Plant';
import { publicImageUrl } from '../domain/image-url';
import type { PlantRepository } from '../domain/PlantRepository';
import { plantShareUrl } from './plant-text';
import { prepareReturn } from '@/core/navigation/return-trip';
import { ShareButton } from './ShareButton';
import { snapshotOf, type PlantSnapshot } from './plant-snapshot';
import styles from './plants.module.css';

export type DetailSelectionPort = Readonly<{
  isSelected: (plantId: string) => boolean;
  toggle: (plant: PlantSnapshot) => void;
}>;

type State =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; plant: Plant };

/**
 * One plant page. The plant is read on every open, so the price shown is never stale.
 * The repository and selection come from the route.
 */
export function PlantDetail({
  slug,
  repository,
  bucket,
  selection,
}: {
  slug: string;
  repository: PlantRepository;
  bucket: string;
  selection: DetailSelectionPort;
}) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [photo, setPhoto] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const swipeStart = useRef<number | null>(null);
  const swiped = useRef(false);

  useEffect(() => {
    let cancelled = false;
    repository
      .findPlantBySlug(slug)
      .then((plant) => {
        if (cancelled) return;
        setState(plant ? { status: 'ready', plant } : { status: 'missing' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [repository, slug]);

  if (state.status === 'loading') return <p role="status">טוען את הצמח…</p>;
  if (state.status === 'missing')
    return <p role="alert">לא מצאנו את הצמח הזה. אפשר לחזור לקטלוג.</p>;
  if (state.status === 'error')
    return <p role="alert">לא הצלחנו לטעון את הצמח כרגע. נסו לרענן את הדף.</p>;

  const plant = state.plant;
  const images = plant.images.map((image) => ({
    url: publicImageUrl(bucket, image.storagePath),
    alt: image.alt || plant.name,
    ...(image.caption ? { caption: image.caption } : {}),
    ...(image.label ? { label: image.label } : {}),
  }));
  const current = images[photo] ?? images[0];
  const chosen = selection.isSelected(plant.id);

  return (
    <article className={styles.detail}>
      <Link
        href="/catalog"
        className={styles.backLink}
        onClick={() => prepareReturn(slug)}
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M9 6l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        חזרה לקטלוג
      </Link>
      <h1>{plant.name}</h1>
      {current ? (
        <div className={styles.gallery}>
          <div
            className={styles.galleryFrame}
            onPointerDown={(event) => {
              swipeStart.current = event.clientX;
              swiped.current = false;
            }}
            onPointerUp={(event) => {
              if (swipeStart.current === null || images.length < 2) return;
              const dx = event.clientX - swipeStart.current;
              swipeStart.current = null;
              if (Math.abs(dx) > 40) {
                swiped.current = true;
                setPhoto(
                  dx < 0
                    ? (photo + 1) % images.length
                    : (photo - 1 + images.length) % images.length,
                );
              }
            }}
          >
            <button
              type="button"
              className={styles.galleryImage}
              onClick={() => {
                // A swipe ends on the photo too; it must not open the enlarged view.
                if (swiped.current) {
                  swiped.current = false;
                  return;
                }
                setZoom(photo);
              }}
              aria-label={`הגדל את התמונה: ${current.alt}`}
            >
              {/* Full-size Storage photo; next/image would need a loader config for these URLs. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={current.url} alt={current.alt} />
            </button>
            {current.label ? (
              // The label of the photo on show; it changes with the photo.
              <div className={styles.imageLabelLowRow} key={photo}>
                <span className={styles.imageLabel}>{current.label}</span>
              </div>
            ) : null}
          </div>
          {images.length > 1 ? (
            <div className={styles.galleryNav}>
              {/* Same arrows as the enlarged photo: next on the right, previous on the left. */}
              <IconButton
                label="התמונה הבאה"
                onClick={() => setPhoto((photo + 1) % images.length)}
              >
                ‹
              </IconButton>
              <span aria-live="polite" dir="ltr">
                {photo + 1} / {images.length}
              </span>
              <IconButton
                label="התמונה הקודמת"
                onClick={() =>
                  setPhoto((photo - 1 + images.length) % images.length)
                }
              >
                ›
              </IconButton>
            </div>
          ) : null}
          {images.length > 1 ? (
            <div
              className={styles.galleryDots}
              role="group"
              aria-label="בחירת תמונה"
            >
              {images.map((image, i) => (
                <button
                  key={image.url}
                  type="button"
                  className={`${styles.dot} ${i === photo ? styles.dotOn : ''}`}
                  aria-label={`תמונה ${i + 1}`}
                  aria-current={i === photo ? 'true' : undefined}
                  onClick={() => setPhoto(i)}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {plant.size ? <p className={styles.size}>{plant.size}</p> : null}
      <p className={styles.detailPrice}>
        <Price price={plant.price} salePrice={plant.salePrice} />
      </p>
      {plant.description ? (
        <p className={styles.detailDescription}>{plant.description}</p>
      ) : null}
      <div className={styles.detailShare}>
        <ShareButton
          url={plantShareUrl(
            plant,
            typeof window === 'undefined' ? '' : window.location.origin,
          )}
          name={plant.name}
        />
      </div>
      {plant.available ? (
        <div className={styles.detailAction}>
          <Button
            variant={chosen ? 'ghost' : 'primary'}
            aria-pressed={chosen}
            onClick={() => selection.toggle(snapshotOf(plant, bucket))}
          >
            {chosen ? 'הסר מההזמנה' : 'הוספה להזמנה'}
          </Button>
        </div>
      ) : (
        <p className={styles.size}>הצמח לא זמין כרגע.</p>
      )}
      <Lightbox
        images={images}
        index={zoom}
        onIndexChange={setZoom}
        onClose={() => setZoom(null)}
      />
    </article>
  );
}
