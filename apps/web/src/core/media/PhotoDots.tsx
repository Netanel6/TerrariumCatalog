import styles from './media.module.css';

/**
 * Position dots over the bottom of a photo. The one look used everywhere a photo has several
 * pictures: the catalog card, the plant page, the enlarged view and the cart's photo.
 * Parent must be position: relative.
 */
export function PhotoDots({
  count,
  index,
  onSelect,
}: {
  count: number;
  index: number;
  onSelect: (index: number) => void;
}) {
  if (count < 2) return null;
  return (
    <div className={styles.dots} role="group" aria-label="בחירת תמונה">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          className={`${styles.dot} ${i === index ? styles.dotOn : ''}`}
          aria-label={`תמונה ${i + 1}`}
          aria-current={i === index ? 'true' : undefined}
          onClick={() => onSelect(i)}
        />
      ))}
    </div>
  );
}
