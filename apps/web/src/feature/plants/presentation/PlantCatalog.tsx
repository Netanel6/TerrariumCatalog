'use client';

import { useEffect, useState } from 'react';
import { Chip } from '@/core/designsystem/Chip';
import type { Category, Plant } from '../domain/Plant';
import { publicImageUrl } from '../domain/image-url';
import type { PlantRepository } from '../domain/PlantRepository';
import { visibleCategories } from '../domain/categories';
import { Lightbox, type LightboxImage } from '@/core/media/Lightbox';
import { PlantCard } from './PlantCard';
import { plantShareUrl } from './plant-text';
import { snapshotOf, type PlantSnapshot } from './plant-snapshot';
import styles from './plants.module.css';
import {
  clearReturnSlug,
  readReturnSlug,
  readReturnY,
} from '@/core/navigation/return-trip';
import {
  scrollElementToCenter,
  scrollPageTo,
} from '@/core/designsystem/useScrollLock';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; categories: Category[]; plants: Plant[] };

const ALL = 'all';

/** What the catalog needs from the shared selection. Passed in by the route. */
export type SelectionPort = Readonly<{
  isSelected: (plantId: string) => boolean;
  toggle: (plant: PlantSnapshot) => void;
  sync: (plants: readonly PlantSnapshot[]) => void;
}>;

/**
 * Catalog grid. The repository and selection are passed in by the route, so this component
 * imports neither the data layer nor the selection feature.
 */
export function PlantCatalog({
  repository,
  bucket,
  selection,
  whatsappUrl,
}: {
  repository: PlantRepository;
  bucket: string;
  selection: SelectionPort;
  /** Shared WhatsApp link from the site settings; empty hides the link. */
  whatsappUrl: string;
}) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [category, setCategory] = useState<string>(ALL);
  const [viewer, setViewer] = useState<{
    images: readonly LightboxImage[];
    index: number;
  } | null>(null);
  const { sync } = selection;

  // Back from a plant page: scroll to that plant's card, then forget the return.
  useEffect(() => {
    if (state.status !== 'ready') return;
    const slug = readReturnSlug();
    if (!slug) return;
    // Images and fonts settle after the first scroll, so the card is brought back again shortly after.
    const exactY = readReturnY();
    // The page was hidden on the way back (see the head script). Show it once the place is set.
    const reveal = () =>
      document.documentElement.removeAttribute('data-returning');
    const bring = () => {
      if (exactY !== null) {
        scrollPageTo(exactY);
        return;
      }
      const card = document.getElementById(`plant-${slug}`);
      if (card) scrollElementToCenter(card);
    };
    bring();
    requestAnimationFrame(reveal);
    const timers = [
      window.setTimeout(bring, 350),
      window.setTimeout(() => {
        bring();
        clearReturnSlug();
      }, 900),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([repository.listCategories(), repository.listPlants()])
      .then(([categories, plants]) => {
        if (cancelled) return;
        setState({ status: 'ready', categories, plants });
        sync(plants.map((plant) => snapshotOf(plant, bucket)));
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [repository, bucket, sync]);

  if (state.status === 'loading') return <p role="status">טוען את הקטלוג…</p>;
  if (state.status === 'error') {
    return (
      <p role="alert">לא הצלחנו לטעון את הצמחים כרגע. נסו לרענן את הדף.</p>
    );
  }

  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const { categories, plants } = state;
  const shown = visibleCategories(categories, plants);
  const list = plants.filter(
    (plant) => category === ALL || plant.categoryId === category,
  );

  function toggle(id: string) {
    const plant = plants.find((item) => item.id === id);
    if (plant) selection.toggle(snapshotOf(plant, bucket));
  }

  return (
    <>
      <div className={styles.chips} role="group" aria-label="קטגוריות">
        <Chip selected={category === ALL} onClick={() => setCategory(ALL)}>
          הכל
        </Chip>
        {shown.map((item) => (
          <Chip
            key={item.id}
            selected={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {item.name}
          </Chip>
        ))}
      </div>
      {list.length === 0 ? (
        <p className={styles.empty}>אין צמחים בקטגוריה הזו כרגע.</p>
      ) : (
        <ul className={styles.grid}>
          {list.map((plant) => (
            <li key={plant.id} id={`plant-${plant.slug}`}>
              <PlantCard
                plant={plant}
                images={plant.images.map((image) => ({
                  url: publicImageUrl(bucket, image.storagePath),
                  alt: image.alt || plant.name,
                  ...(image.label ? { label: image.label } : {}),
                }))}
                shareUrl={
                  origin
                    ? plantShareUrl(plant, origin)
                    : `/catalog/${plant.slug}`
                }
                selected={selection.isSelected(plant.id)}
                onToggle={toggle}
                onOpenImage={(index) =>
                  setViewer({ images: cardImages(plant, bucket), index })
                }
              />
            </li>
          ))}
        </ul>
      )}
      <p className={styles.waHint}>
        {whatsappUrl ? (
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            לשאלות בוואטסאפ
          </a>
        ) : null}
      </p>
      <Lightbox
        images={viewer?.images ?? []}
        index={viewer?.index ?? null}
        onIndexChange={(index) =>
          setViewer((current) => (current ? { ...current, index } : current))
        }
        onClose={() => setViewer(null)}
      />
    </>
  );
}

function cardImages(plant: Plant, bucket: string): LightboxImage[] {
  return plant.images.map((image) => ({
    url: publicImageUrl(bucket, image.storagePath),
    alt: image.alt || plant.name,
    ...(image.caption ? { caption: image.caption } : {}),
    ...(image.label ? { label: image.label } : {}),
  }));
}
