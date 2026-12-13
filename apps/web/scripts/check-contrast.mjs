// Checks WCAG 2.2 contrast for every text and background pair the design system uses.
// Run: npm run contrast. Exits with status 1 if any pair is below its minimum ratio.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Each pair names two tokens from tokens.css, the minimum ratio, and where it is used.
// 4.5:1 for text (WCAG 1.4.3), 3:1 for non-text UI such as borders and focus rings (WCAG 1.4.11).
export const PAIRS = [
  { fg: 'ink', bg: 'paper', min: 4.5, use: 'Body text on page' },
  { fg: 'ink', bg: 'card', min: 4.5, use: 'Card and dialog text' },
  { fg: 'ink', bg: 'sage', min: 4.5, use: 'Text on sage surfaces' },
  { fg: 'moss', bg: 'paper', min: 4.5, use: 'Secondary text on page' },
  { fg: 'moss', bg: 'card', min: 4.5, use: 'Secondary text on card' },
  { fg: 'moss', bg: 'sage', min: 4.5, use: 'Secondary text on sage' },
  { fg: 'btn', bg: 'paper', min: 4.5, use: 'Ghost button text' },
  { fg: 'btn', bg: 'sage', min: 4.5, use: 'Ghost button hover, available tag' },
  { fg: 'on-primary', bg: 'btn', min: 4.5, use: 'Primary button text' },
  { fg: 'on-primary', bg: 'checked', min: 4.5, use: 'Selected chip text' },
  { fg: 'on-sale', bg: 'sale', min: 4.5, use: 'Sale price badge' },
  { fg: 'sale', bg: 'card', min: 4.5, use: 'Sale tag text' },
  {
    fg: 'unavailable-text',
    bg: 'unavailable-bg',
    min: 4.5,
    use: 'Unavailable tag',
  },
  {
    fg: 'btn',
    bg: 'paper',
    min: 3,
    use: 'Ghost button border and icon button',
  },
  { fg: 'focus', bg: 'paper', min: 3, use: 'Focus ring on page' },
  { fg: 'focus', bg: 'card', min: 3, use: 'Focus ring on card and dialog' },
];

export function parseTokens(css) {
  const root = css.match(/:root\s*\{([^}]*)\}/);
  if (!root) throw new Error('tokens.css has no :root block');
  const tokens = {};
  for (const match of root[1].matchAll(
    /--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g,
  )) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

export function luminance(hex) {
  const channels = [1, 3, 5].map((index) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

export function checkPairs(tokens, pairs = PAIRS) {
  return pairs.map((pair) => {
    const fg = tokens[pair.fg];
    const bg = tokens[pair.bg];
    if (!fg || !bg) {
      throw new Error(
        `Missing token for "${pair.use}": ${pair.fg} / ${pair.bg}`,
      );
    }
    const ratio = contrastRatio(fg, bg);
    return { ...pair, fgHex: fg, bgHex: bg, ratio, ok: ratio >= pair.min };
  });
}

function main() {
  const tokensPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    '../src/core/designsystem/tokens.css',
  );
  const results = checkPairs(parseTokens(readFileSync(tokensPath, 'utf8')));
  for (const result of results) {
    const mark = result.ok ? 'PASS' : 'FAIL';
    console.log(
      `${mark}  ${result.ratio.toFixed(2).padStart(5)}:1 (min ${result.min})  ${result.fg} on ${result.bg}  - ${result.use}`,
    );
  }
  const failed = results.filter((result) => !result.ok);
  if (failed.length > 0) {
    console.error(`${failed.length} of ${results.length} pairs below minimum.`);
    process.exit(1);
  }
  console.log(`All ${results.length} pairs meet WCAG AA.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
