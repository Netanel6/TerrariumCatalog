// Pure vine geometry and retraction math. No DOM, no timers, so it runs the same
// on the server and in the browser and is deterministic for a given seed.

/** Fixed drawing space. The SVG scales to the header width, so the markup is identical on server and client. */
export const VINE_WIDTH = 1000;
export const VINE_HEIGHT = 170;

/** Scroll distance (px) over which the vines fully retract. */
export const RETRACT_DISTANCE = 160;
/** Time (ms) the regrowth takes once the page is back at the top. */
export const REGROW_MS = 2200;

/** Mulberry32: small, seeded, fast. Replaces Math.random so output is repeatable. */
export function mulberry32(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Leaf = Readonly<{
  x: number;
  y: number;
  angle: number;
  scale: number;
  color: string;
}>;

export type Flower = Readonly<{
  x: number;
  y: number;
  radius: number;
  color: string;
  delay: number;
}>;

export type Vine = Readonly<{
  id: number;
  originX: number;
  path: string;
  stroke: string;
  strokeWidth: number;
  leaves: readonly Leaf[];
  tip: Readonly<{ x: number; y: number }>;
  flower?: Flower;
  /** Order in which this vine starts to retract, 0 to 0.65. */
  retractStart: number;
  /** Share of the retraction range this vine takes, so vines retract in a staggered way. */
  retractSpan: number;
  /** Twist direction and size in degrees, used while retracting. */
  twist: number;
  swayDuration: number;
  swayDelay: number;
}>;

const STROKES = ['#3f6b3d', '#4f7a45', '#5c8a4c'] as const;
const LEAF_COLORS = [
  '#4c7a45',
  '#5c8a4c',
  '#6a9a55',
  '#7aa862',
  '#3f6b3d',
  '#86b36a',
] as const;
const FLOWER_COLORS = [
  '#d98e7e',
  '#b5562f',
  '#e3c26a',
  '#a99bc2',
  '#f0e2c0',
  '#e8a0a8',
  '#c9785a',
] as const;

/**
 * Builds the vines for a given seed. `density` scales how many vines are drawn
 * (1 = the mockup's count). Node count grows with density, so keep it near 1 on
 * phones; the perf budget test checks the default.
 */
export function buildVines(seed = 11, density = 1): Vine[] {
  const random = mulberry32(seed);
  const total = Math.round((VINE_WIDTH / 10) * density);
  const layers = [
    {
      share: 0.34,
      minLen: 60,
      maxLen: 150,
      width: 1.2,
      stroke: STROKES[0],
      leafScale: 1,
    },
    {
      share: 0.34,
      minLen: 40,
      maxLen: 135,
      width: 1.7,
      stroke: STROKES[1],
      leafScale: 1,
    },
    {
      share: 0.32,
      minLen: 30,
      maxLen: 110,
      width: 2.2,
      stroke: STROKES[2],
      leafScale: 1.2,
    },
  ];
  const vines: Vine[] = [];
  let id = 0;

  for (const layer of layers) {
    const count = Math.round(total * layer.share);
    for (let s = 0; s < count; s += 1) {
      const originX = 14 + random() * (VINE_WIDTH - 28);
      const length = layer.minLen + random() * (layer.maxLen - layer.minLen);
      const amplitude = 8 + random() * 14;
      const frequency = 0.8 + random() * 0.8;
      const phase = random() * 6.28;
      const segments = Math.max(4, Math.floor(length / 14));

      const points: [number, number][] = [];
      for (let i = 0; i <= segments; i += 1) {
        const y = (length * i) / segments;
        points.push([
          originX +
            amplitude * Math.sin(phase + (frequency * y) / 20) +
            (random() * 4 - 2),
          y,
        ]);
      }

      let d = `M${points[0]![0].toFixed(1)} 0`;
      for (let i = 1; i < points.length - 1; i += 1) {
        const [px, py] = points[i]!;
        const [nx, ny] = points[i + 1]!;
        d += ` Q${px.toFixed(1)} ${py.toFixed(1)} ${((px + nx) / 2).toFixed(1)} ${((py + ny) / 2).toFixed(1)}`;
      }
      const [lx, ly] = points[segments]!;
      d += ` L${lx.toFixed(1)} ${ly.toFixed(1)}`;

      const leaves: Leaf[] = [];
      for (let i = 1; i < points.length; i += 1) {
        const [px, py] = points[i]!;
        for (const side of [-1, 1]) {
          if (random() < 0.8) {
            leaves.push({
              x: px,
              y: py + (random() * 6 - 3),
              angle: side > 0 ? 18 + random() * 40 : 180 - (18 + random() * 40),
              scale: (0.5 + random() * 0.4) * layer.leafScale,
              color: LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)]!,
            });
          }
        }
      }

      const flower: Flower | undefined =
        random() < 0.25
          ? {
              x: lx,
              y: ly + 2,
              radius: 4.2 + random() * 1.6,
              color:
                FLOWER_COLORS[Math.floor(random() * FLOWER_COLORS.length)]!,
              delay: random() * 0.7,
            }
          : undefined;

      vines.push({
        id,
        originX,
        path: d,
        stroke: layer.stroke,
        strokeWidth: layer.width,
        leaves,
        tip: { x: lx, y: ly },
        ...(flower ? { flower } : {}),
        retractStart: random() * 0.65,
        retractSpan: 0.3 + random() * 0.25,
        twist: (random() < 0.5 ? -1 : 1) * (4 + random() * 10),
        swayDuration: 5 + random() * 5,
        swayDelay: -random() * 8,
      });
      id += 1;
    }
  }
  return vines;
}

/** Retraction amount from the scroll position: 0 at the top, 1 once fully retracted. */
export function retractProgress(scrollY: number): number {
  return Math.max(0, Math.min(1, scrollY / RETRACT_DISTANCE));
}

/** Per-vine retraction: rotate, skew and shrink with a stagger, plus fade-out. */
export function vineRetraction(
  vine: Vine,
  progress: number,
): { transform: string; opacity: number } {
  const q = Math.max(
    0,
    Math.min(1, (progress - vine.retractStart) / vine.retractSpan),
  );
  if (q === 0) return { transform: 'none', opacity: 1 };
  return {
    transform: `rotate(${(q * vine.twist).toFixed(2)}deg) skewX(${(-q * vine.twist * 0.7).toFixed(2)}deg) scaleY(${(1 - q * 0.98).toFixed(3)})`,
    opacity: 1 - q * 0.85,
  };
}

/** Eased regrowth from `from` to 0 after `elapsedMs`, over `durationMs`. */
export function regrowValue(
  from: number,
  elapsedMs: number,
  durationMs = REGROW_MS,
): number {
  const k = Math.min(1, Math.max(0, elapsedMs / durationMs));
  const eased = 1 - (1 - k) * (1 - k);
  return from * (1 - eased);
}
