import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearReopenCart,
  clearReturnSlug,
  hasReopenCart,
  readReturnSlug,
  rememberOrigin,
  rememberPlantVisit,
} from '@/core/navigation/return-trip';

describe('return trip', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    clearReturnSlug();
    clearReopenCart();
  });

  it('opening the plant page after the catalog records the return to its card', () => {
    rememberOrigin('macodes', 'catalog');
    rememberPlantVisit('macodes');
    expect(readReturnSlug()).toBe('macodes');
    expect(hasReopenCart()).toBe(false);
  });

  it('opening the plant page from the cart also reopens the cart', () => {
    rememberOrigin('macodes', 'cart');
    rememberPlantVisit('macodes');
    expect(readReturnSlug()).toBe('macodes');
    expect(hasReopenCart()).toBe(true);
  });

  it('records nothing for a plant the visitor did not come from', () => {
    rememberOrigin('macodes', 'catalog');
    rememberPlantVisit('labisia');
    expect(readReturnSlug()).toBeNull();
    expect(hasReopenCart()).toBe(false);
  });
});
