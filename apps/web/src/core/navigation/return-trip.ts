/**
 * Remembers where a visitor came from, so the plant page's "back to catalog" link can
 * return to that plant: the catalog scrolls to its card, and the cart reopens if it was open.
 * Session storage only: a fresh visit to a plant page has no record and falls back to the top of the catalog.
 */

const ORIGIN_KEY = 'terrarium.origin.v1';
const RESTORE_KEY = 'terrarium.restore.v1';
const REOPEN_CART_KEY = 'terrarium.reopenCart.v1';

export type Origin = 'cart' | 'catalog';

type Stored = Readonly<{ slug: string; via: Origin }>;

function read(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode). The link then falls back to the top of the catalog.
  }
}

/** Called when a visitor opens a plant from the catalog or from the cart. */
export function rememberOrigin(slug: string, via: Origin): void {
  const stored: Stored = { slug, via };
  write(ORIGIN_KEY, JSON.stringify(stored));
}

function readOrigin(): Stored | null {
  const raw = read(ORIGIN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Stored;
  } catch {
    return null;
  }
}

/** Called by the plant page's back link, just before it navigates to the catalog. */
export function prepareReturn(slug: string): void {
  const origin = readOrigin();
  if (!origin || origin.slug !== slug) {
    write(RESTORE_KEY, null);
    write(REOPEN_CART_KEY, null);
    return;
  }
  write(RESTORE_KEY, slug);
  write(REOPEN_CART_KEY, origin.via === 'cart' ? '1' : null);
}

/**
 * Called when the plant page opens. Records the return up front, so the browser's own back
 * button works the same as the site's back link (both bring the visitor to the same card).
 */
export function rememberPlantVisit(slug: string): void {
  prepareReturn(slug);
}

/** The plant the catalog should scroll to, if the visitor came back from its page. */
export function readReturnSlug(): string | null {
  return read(RESTORE_KEY);
}

export function clearReturnSlug(): void {
  write(RESTORE_KEY, null);
}

/** Whether the cart should reopen on the catalog. Only reads; clearReopenCart() ends it. */
export function hasReopenCart(): boolean {
  return read(REOPEN_CART_KEY) === '1';
}

export function clearReopenCart(): void {
  write(REOPEN_CART_KEY, null);
}
