import styles from './primitives.module.css';

const shekel = new Intl.NumberFormat('he-IL', {
  style: 'currency',
  currency: 'ILS',
  maximumFractionDigits: 0,
});

/** A sale price is shown only when it is a real discount (lower than the regular price). */
export function hasSalePrice(
  price: number,
  salePrice?: number,
): salePrice is number {
  return salePrice !== undefined && salePrice < price;
}

export function Price({
  price,
  salePrice,
}: {
  price: number;
  salePrice?: number | undefined;
}) {
  if (!hasSalePrice(price, salePrice)) {
    return <span className={styles.price}>{shekel.format(price)}</span>;
  }
  return (
    <span className={styles.price}>
      <span className={styles.visuallyHidden}>מחיר מבצע</span>
      <span className={`${styles.priceNow} ${styles.priceSale}`}>
        {shekel.format(salePrice)}
      </span>
      <span className={styles.visuallyHidden}>מחיר רגיל</span>
      <s className={styles.priceWas}>{shekel.format(price)}</s>
    </span>
  );
}
