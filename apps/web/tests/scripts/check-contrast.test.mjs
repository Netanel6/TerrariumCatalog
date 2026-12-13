import { describe, expect, it } from 'vitest';
import {
  PAIRS,
  checkPairs,
  contrastRatio,
  parseTokens,
} from '../../scripts/check-contrast.mjs';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const tokensCss = readFileSync(
  path.join(here, '../../src/core/designsystem/tokens.css'),
  'utf8',
);

describe('contrastRatio', () => {
  it('gives 21:1 for black on white and 1:1 for identical colours', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5);
  });
});

describe('design tokens', () => {
  it('every pair used by a component meets its WCAG minimum', () => {
    const failing = checkPairs(parseTokens(tokensCss)).filter((r) => !r.ok);
    expect(
      failing.map((r) => `${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)}`),
    ).toEqual([]);
  });

  it('names only tokens that exist in tokens.css', () => {
    const tokens = parseTokens(tokensCss);
    for (const pair of PAIRS) {
      expect(tokens[pair.fg], pair.fg).toBeDefined();
      expect(tokens[pair.bg], pair.bg).toBeDefined();
    }
  });
});
