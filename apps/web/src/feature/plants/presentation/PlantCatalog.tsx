'use client';

import { useEffect, useState } from 'react';
import { Chip } from '@/core/designsystem/Chip';
import { shop } from '@/core/config/shop';
import type { Category, Plant } from '../domain/Plant';
import { publicImageUrl } from '../domain/image-url';
import type { PlantRepository } from '../domain/PlantRepository';
import { visibleCategories } from '../domain/categories';
import { effectivePrice } from '../domain/plant-invariants';
import { PlantCard } from './PlantCard';
import { plantShareUrl } from './plant-text';
import styles from './plants.module.css';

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

export type PlantSnapshot = Readonly<{
  plantId: string;
  name: string;
  unitPrice: number;
  imageUrl: string;
  available: boolean;
}>;

/**
 * Catalog grid. The repository and selection are passed in by the route, so this component
 * imports neither the data layer nor the selection feature.
 */
export function PlantCatalog({
  repository,
  bucket,
  selection,
}: {
  repository: PlantRepository;
  bucket: string;
  selection: SelectionPort;
}) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [category, setCategory] = useState<string>(ALL);
  const { sync } = selection;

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
            <li key={plant.id}>
              <PlantCard
                plant={plant}
                images={plant.images.map((image) => ({
                  url: publicImageUrl(bucket, image.storagePath),
                  alt: image.alt || plant.name,
                }))}
                shareUrl={
                  origin
                    ? plantShareUrl(plant, origin)
                    : `/catalog/${plant.slug}`
                }
                selected={selection.isSelected(plant.id)}
                onToggle={toggle}
              />
            </li>
          ))}
        </ul>
      )}
      <p className={styles.waHint}>
        {shop.whatsappUrl ? (
          <a href={shop.whatsappUrl} target="_blank" rel="noopener noreferrer">
            לשאלות בוואטסאפ
          </a>
        ) : null}
      </p>
    </>
  );
}

function snapshotOf(plant: Plant, bucket: string): PlantSnapshot {
  const first = plant.images[0];
  return {
    plantId: plant.id,
    name: plant.name,
    unitPrice: effectivePrice(plant),
    imageUrl: first ? publicImageUrl(bucket, first.storagePath) : '',
    available: plant.available,
  };
}
