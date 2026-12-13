'use client';

import { useEffect, useState } from 'react';
import { loadSiteContent } from './site-content-client';
import type { SiteContent } from './SiteContent';

export type SiteContentState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; content: SiteContent };

/** Site content for client components. Starts loading after mount, so static HTML has no content. */
export function useSiteContent(): SiteContentState {
  const [state, setState] = useState<SiteContentState>({ status: 'loading' });
  useEffect(() => {
    let cancelled = false;
    loadSiteContent()
      .then((content) => {
        if (!cancelled) setState({ status: 'ready', content });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
