'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/core/designsystem/Button';
import { Price } from '@/core/designsystem/Price';
import { Lightbox } from '@/core/media/Lightbox';
import type { Plant } from '../domain/Plant';
import { publicImageUrl } from '../domain/image-url';
import type { PlantRepository } from '../domain/PlantRepository';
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
  }));
  const current = images[photo] ?? images[0];
  const chosen = selection.isSelected(plant.id);

  return (
    <article className={styles.detail}>
      <h1>{plant.name}</h1>
      {current ? (
        <div className={styles.gallery}>
          <button
            type="button"
            className={styles.galleryImage}
            onClick={() => setZoom(photo)}
            aria-label={`הגדל את התמונה: ${current.alt}`}
          >
            {/* Full-size Storage photo; next/image would need a loader config for these URLs. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.url} alt={current.alt} />
          </button>
          {images.length > 1 ? (
            <div className={styles.galleryNav}>
              <Button
                variant="ghost"
                onClick={() =>
                  setPhoto((photo - 1 + images.length) % images.length)
                }
              >
                הקודמת
              </Button>
              <span aria-live="polite">
                {photo + 1} / {images.length}
              </span>
              <Button
                variant="ghost"
                onClick={() => setPhoto((photo + 1) % images.length)}
              >
                הבאה
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
      {plant.size ? <p className={styles.size}>{plant.size}</p> : null}
      <p className={styles.detailPrice}>
        <Price price={plant.price} salePrice={plant.salePrice} />
      </p>
      {plant.description ? (
        <p className={styles.description}>{plant.description}</p>
      ) : null}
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
