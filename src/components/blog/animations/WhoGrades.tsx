'use client';

import data from '../../../data/benchmark-landscape.json';
import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { lerp, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

const PX = 4.9; // height per 1% of index weight
const BASE = 262;
const W = 158;
const CATS = ['Knowledge work', 'Coding', 'Science', 'General'];
const GRADERS = [
  { name: 'Scripts only', note: 'tests and state checks' },
  { name: 'LLM matches answer', note: 'against a known answer' },
  { name: 'LLM judges quality', note: 'rubric or head-to-head' },
];
const items = data.aaIndex;

/** Bottom offset of each card when stacked by the given key. */
const stack = (key: 'category' | 'grader') =>
  items.map((it, i) => items.slice(0, i).filter(o => o[key] === it[key]).reduce((n, o) => n + o.weight, 0));
const BY_CAT = stack('category');
const BY_GRADER = stack('grader');
const total = (key: 'category' | 'grader', k: number) => items.filter(o => o[key] === k).reduce((n, o) => n + o.weight, 0);
const xCat = (k: number) => 20 + k * 174;
const xGr = (k: number) => 60 + k * 221;

/** The Artificial Analysis index, first stacked by what it tests, then by who does the grading. */
export default function WhoGrades() {
  const clock = useClock({ duration: 6000, loop: false });
  const p = smooth(0.35, 0.7, clock.t);

  return (
    <MotionFigure
      clock={clock}
      heading="What the index tests, then who marks the paper"
      caption="Artificial Analysis Intelligence Index v5.1.1. Card height is the evaluation’s weight in the index; the regrouping is mine, from the published methodology. FrontierCode and FrontierPhysics also use scripted checks before the LLM judge."
      phases={[
        { label: 'by category', at: 0.2, from: 0 },
        { label: 'by grader', at: 0.95, from: 0.52 },
      ]}
    >
      <svg viewBox="0 0 720 318" className={styles.svg} role="img" aria-labelledby="wg-t wg-d">
        <title id="wg-t">Artificial Analysis index weights by category and by type of grader</title>
        <desc id="wg-d">
          {GRADERS.map((g, k) => `${g.name}: ${total('grader', k)} percent, from ${items.filter(i => i.grader === k).map(i => `${i.name} ${i.weight}`).join(', ')}.`).join(' ')}
        </desc>
        {items.map((it, i) => {
          const h = it.weight * PX;
          const x = lerp(xCat(it.category), xGr(it.grader), p);
          const y = BASE - lerp(BY_CAT[i], BY_GRADER[i], p) * PX - h;
          return (
            <g key={it.name} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <rect width={W} height={h - 2} rx={5} style={{ fill: 'var(--surface)' }} />
              <rect width={W} height={h - 2} rx={5} className={styles.chip} />
              <rect width={W} height={h - 2} rx={5} opacity={p}
                className={it.grader === 0 ? styles.chipTeal : it.grader === 2 ? styles.chipAmber : styles.chip} />
              <text x={10} y={h / 2 + 3.5} className={styles.sub} style={{ fill: 'var(--text-primary)', fontSize: 12 }}>{it.name}</text>
              <text x={W - 10} y={h / 2 + 3.5} textAnchor="end" className={styles.label}>{it.weight}%</text>
            </g>
          );
        })}
        <g opacity={1 - smooth(0, 0.4, p)}>
          {CATS.map((c, k) => (
            <g key={c}>
              <text x={xCat(k) + W / 2} y={284} textAnchor="middle" className={styles.sub} style={{ fill: 'var(--text-primary)', fontSize: 14 }}>{c}</text>
              <text x={xCat(k) + W / 2} y={303} textAnchor="middle" className={styles.label}>{total('category', k)}%</text>
            </g>
          ))}
        </g>
        <g opacity={smooth(0.6, 1, p)}>
          {GRADERS.map((g, k) => (
            <g key={g.name}>
              <text x={xGr(k) + W / 2} y={284} textAnchor="middle" className={styles.sub} style={{ fill: 'var(--text-primary)', fontSize: 14 }}>
                {g.name} · {total('grader', k)}%
              </text>
              <text x={xGr(k) + W / 2} y={303} textAnchor="middle" className={styles.label}>{g.note}</text>
            </g>
          ))}
        </g>
      </svg>
    </MotionFigure>
  );
}
