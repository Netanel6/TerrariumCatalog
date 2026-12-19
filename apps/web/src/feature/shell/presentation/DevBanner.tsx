import styles from './shell.module.css';

/** A strip above the header that marks a dev build. The layout never renders it for prod. */
export function DevBanner() {
  return (
    <div className={styles.devBanner} role="note">
      סביבת פיתוח – הנתונים כאן אינם האתר האמיתי
    </div>
  );
}
