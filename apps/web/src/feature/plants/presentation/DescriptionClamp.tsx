'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import styles from './plants.module.css';

/** Two-line clamp. The "more" button appears only when the text is really cut. */
export function DescriptionClamp({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      if (!expanded)
        setTruncated(element.scrollHeight > element.clientHeight + 2);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [text, expanded]);

  if (!text) return null;
  return (
    <>
      <p
        ref={ref}
        className={`${styles.description} ${expanded ? styles.descriptionOpen : ''}`}
      >
        {text}
      </p>
      {truncated || expanded ? (
        <button
          type="button"
          className={styles.more}
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? 'פחות' : 'עוד'}
        </button>
      ) : null}
    </>
  );
}
