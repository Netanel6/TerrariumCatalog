'use client';

import { useEffect, useState } from 'react';
import { Chip } from '@/core/designsystem/Chip';
import { shop } from '@/core/config/shop';
import type { Category, Plant } from '../domain/Plant';
import { publicImageUrl } from '../domain/image-url';
import type { PlantRepository } from '../domain/PlantRepository';
import { visibleCategories } from '../domain/categories';
import { PlantCard } from './PlantCard';
import { plantShareUrl } from './plant-text';
import styles from './plants.module.css';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; categories: Category[]; plants: Plant[] };

const ALL = 'all';

/**
 * Catalog grid. The repository is passed in by the route, so this component does not
 * import the data layer. Selection is local for now; C5 moves it into the shared provider.
 */
export function PlantCatalog({
  repository,
  bucket,
}: {
  repository: PlantRepository;
  bucket: string;
}) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [category, setCategory] = useState<string>(ALL);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    Promise.all([repository.listCategories(), repository.listPlants()])
      .then(([categories, plants]) => {
        if (!cancelled) setState({ status: 'ready', categories, plants });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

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
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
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
                selected={selected.has(plant.id)}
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
