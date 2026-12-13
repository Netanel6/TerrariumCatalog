'use client';

import Link from 'next/link';
import { Price } from '@/core/designsystem/Price';
import { Tag } from '@/core/designsystem/Tag';
import type { MiscItem, Plant } from '../domain/Plant';
import { DescriptionClamp } from './DescriptionClamp';
import { PlantImageSlider } from './PlantImageSlider';
import type { SliderImage } from './PlantImageSlider';
import { rememberOrigin } from '@/core/navigation/return-trip';
import { ShareButton } from './ShareButton';
import styles from './plants.module.css';

export function PlantCard({
  plant,
  images,
  shareUrl,
  selected,
  onToggle,
  onOpenImage,
  detailLink = true,
}: {
  plant: Plant | MiscItem;
  images: readonly SliderImage[];
  shareUrl: string;
  selected: boolean;
  onToggle: (id: string) => void;
  onOpenImage: (index: number) => void;
  /** Misc items have no detail page, so their name is plain text. */
  detailLink?: boolean;
}) {
  const onSale = plant.salePrice !== undefined && plant.salePrice < plant.price;
  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <PlantImageSlider
          images={images}
          name={plant.name}
          onOpen={onOpenImage}
        />
        <div className={styles.tags}>
          <Tag tone={plant.available ? 'available' : 'unavailable'}>
            {plant.available ? 'זמין' : 'לא זמין'}
          </Tag>
          {onSale ? <Tag tone="sale">מבצע</Tag> : null}
        </div>
      </div>
      <div className={styles.body}>
        <h3 className={styles.title}>
          {detailLink ? (
            <Link
              href={`/catalog/${plant.slug}`}
              className={styles.titleLink}
              onClick={() => rememberOrigin(plant.slug, 'catalog')}
            >
              {plant.name}
            </Link>
          ) : (
            plant.name
          )}
        </h3>
        <DescriptionClamp text={plant.description} />
        <div className={styles.footer}>
          <Price price={plant.price} salePrice={plant.salePrice} />
          <label
            className={`${styles.pick} ${plant.available ? '' : styles.pickDisabled}`}
          >
            <input
              type="checkbox"
              checked={selected}
              disabled={!plant.available}
              onChange={() => onToggle(plant.id)}
              aria-label={`הוספה לרשימה שלי: ${plant.name}`}
            />
            <span aria-hidden="true">{selected ? '✓' : '+'}</span>
          </label>
        </div>
        <ShareButton url={shareUrl} name={plant.name} />
      </div>
    </article>
  );
}
