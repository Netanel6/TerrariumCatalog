'use client';

import { useEffect, useRef } from 'react';
import {
  buildVines,
  vineRetraction,
  type Flower,
  type Leaf,
  VINE_HEIGHT,
  VINE_WIDTH,
} from '../domain/vine-model';
import { useReducedMotion } from '@/core/motion/useReducedMotion';
import { useVineProgress } from './useVineProgress';
import styles from './vines.module.css';

// Built once at module load. The output is deterministic, so server and client agree.
const VINES = buildVines();

const LEAF_SHAPE =
  'M0 0 C-1 -6 5 -8 9 -5 C12 -3 15 -1 18 0 C15 1 12 3 9 5 C5 8 -1 6 0 0Z';
const PETAL = 'M0 0 C-3.5 -4 -3 -10 0 -11 C3 -10 3.5 -4 0 0Z';

function Leaves({ leaves }: { leaves: readonly Leaf[] }) {
  return (
    <>
      {leaves.map((leaf, index) => (
        <path
          key={index}
          d={LEAF_SHAPE}
          fill={leaf.color}
          transform={`translate(${leaf.x.toFixed(1)} ${leaf.y.toFixed(1)}) rotate(${leaf.angle.toFixed(0)}) scale(${leaf.scale.toFixed(2)})`}
        />
      ))}
    </>
  );
}

function FlowerHead({ flower }: { flower: Flower }) {
  return (
    <g
      className={styles.flower}
      style={{ animationDelay: `${flower.delay.toFixed(2)}s` }}
    >
      {[0, 72, 144, 216, 288].map((angle) => (
        <path
          key={angle}
          d={PETAL}
          fill={flower.color}
          opacity={0.95}
          transform={`translate(${flower.x.toFixed(1)} ${flower.y.toFixed(1)}) rotate(${angle}) scale(${(flower.radius / 11).toFixed(2)})`}
        />
      ))}
      <circle
        cx={flower.x}
        cy={flower.y}
        r={flower.radius * 0.32}
        fill="#f4e4a8"
      />
    </g>
  );
}

/**
 * Growing vines in the header. Retract on scroll, regrow at the top, bloom after a regrowth.
 * Paused off screen. Reduced motion draws the full vines with no animation.
 */
export function VinesHeader() {
  const svgRef = useRef<SVGSVGElement>(null);
  const reducedMotion = useReducedMotion();
  const { progress, bloom } = useVineProgress(svgRef, reducedMotion);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      svg.dataset.paused = entry?.isIntersecting ? 'false' : 'true';
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const classes = [
    styles.vines,
    bloom ? styles.bloom : '',
    reducedMotion ? styles.still : '',
  ].join(' ');

  return (
    <div className={styles.clip} aria-hidden="true">
      <svg
        ref={svgRef}
        className={classes}
        viewBox={`0 0 ${VINE_WIDTH} ${VINE_HEIGHT}`}
        preserveAspectRatio="xMidYMin slice"
        focusable="false"
        data-paused="false"
      >
        {VINES.map((vine) => {
          const retraction = reducedMotion
            ? { transform: 'none', opacity: 1 }
            : vineRetraction(vine, progress);
          return (
            <g
              key={vine.id}
              className={reducedMotion ? undefined : styles.sway}
              style={
                reducedMotion
                  ? undefined
                  : {
                      animationDuration: `${vine.swayDuration.toFixed(1)}s`,
                      animationDelay: `${vine.swayDelay.toFixed(1)}s`,
                      transformOrigin: `${vine.originX.toFixed(1)}px 0px`,
                    }
              }
            >
              <g
                style={{
                  transform: retraction.transform,
                  opacity: retraction.opacity,
                  transformOrigin: `${vine.originX.toFixed(1)}px 0px`,
                }}
              >
                <path
                  d={vine.path}
                  fill="none"
                  stroke={vine.stroke}
                  strokeWidth={vine.strokeWidth}
                  strokeLinecap="round"
                />
                <Leaves leaves={vine.leaves} />
                <circle
                  cx={vine.tip.x}
                  cy={vine.tip.y}
                  r={2.6}
                  fill="#86b36a"
                />
                {vine.flower ? <FlowerHead flower={vine.flower} /> : null}
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
