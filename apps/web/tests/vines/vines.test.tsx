import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  REGROW_MS,
  buildVines,
  mulberry32,
  regrowValue,
  retractProgress,
  vineRetraction,
} from '@/feature/vines/domain/vine-model';
import { VinesHeader } from '@/feature/vines/presentation/VinesHeader';

function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('reduce') ? matches : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
    onchange: null,
  })) as unknown as typeof window.matchMedia;
}

describe('vine model', () => {
  it('mulberry32 gives the same sequence for the same seed', () => {
    const a = mulberry32(11);
    const b = mulberry32(11);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect(first.every((n) => n >= 0 && n < 1)).toBe(true);
  });

  it('builds the same vines every time', () => {
    expect(buildVines(11)).toEqual(buildVines(11));
  });

  it('keeps the drawing within a sane size budget', () => {
    const vines = buildVines(11);
    const leaves = vines.reduce((sum, vine) => sum + vine.leaves.length, 0);
    expect(vines).toHaveLength(100);
    expect(leaves).toBeLessThan(2000);
  });

  it('clamps scroll progress between 0 and 1', () => {
    expect(retractProgress(-50)).toBe(0);
    expect(retractProgress(80)).toBe(0.5);
    expect(retractProgress(10000)).toBe(1);
  });

  it('leaves a vine untouched at zero progress and fully folds it at full progress', () => {
    const vine = buildVines(11)[0]!;
    expect(vineRetraction(vine, 0)).toEqual({ transform: 'none', opacity: 1 });
    const folded = vineRetraction(
      { ...vine, retractStart: 0, retractSpan: 0.5 },
      1,
    );
    expect(folded.transform).toMatch(/scaleY\(0\.020\)/);
    expect(folded.opacity).toBeCloseTo(0.15, 5);
  });

  it('regrows from the held value to zero, easing out', () => {
    expect(regrowValue(1, 0)).toBe(1);
    expect(regrowValue(1, REGROW_MS)).toBe(0);
    const mid = regrowValue(1, REGROW_MS / 2);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(0.5);
  });
});

describe('VinesHeader', () => {
  beforeEach(() => setReducedMotion(false));

  it('renders the same markup on the server every time, so hydration matches', () => {
    const first = renderToString(<VinesHeader />);
    expect(renderToString(<VinesHeader />)).toBe(first);
    expect(first).toContain('viewBox="0 0 1000 170"');
  });

  it('stays within the node budget for the default drawing', () => {
    const markup = renderToString(<VinesHeader />);
    const elements = (markup.match(/<(path|circle|g|svg)[\s>]/g) ?? []).length;
    expect(elements).toBeLessThan(2500);
  });

  it('animates the vines when reduced motion is off', () => {
    const { container } = render(<VinesHeader />);
    expect(
      container.querySelectorAll('g[style*="animation-duration"]').length,
    ).toBe(100);
  });

  it('draws the vines still when reduced motion is on', () => {
    setReducedMotion(true);
    const { container } = render(<VinesHeader />);
    expect(
      container.querySelectorAll('g[style*="animation-duration"]').length,
    ).toBe(0);
    expect(container.querySelectorAll('path[stroke]').length).toBe(100);
  });
});
