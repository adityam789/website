'use client';

import data from '../../../data/benchmark-landscape.json';
import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { lerp, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

const { models, suites, publishedWeights } = data.livebench;

/** Weights per suite, in the order of `suites`. */
const VIEWS = [
  { label: 'as published', note: 'long agentic ×2, design and coding ×1.5, the rest ×1', w: publishedWeights },
  { label: 'I fix bugs', note: 'coding only', w: [0, 0, 1, 0, 0, 0, 0] },
  { label: 'I run long agents', note: 'agentic only', w: [1, 0, 0, 0, 0, 0, 0] },
  { label: 'I write reports', note: 'research and design, equal weight', w: [0, 1, 0, 0, 0, 1, 0] },
];
const AT = [0.08, 0.36, 0.64, 0.92];
const score = (s: number[], w: number[]) => s.reduce((n, v, i) => n + v * w[i], 0) / w.reduce((n, v) => n + v, 0);
const TABLE = VIEWS.map(v => models.map(m => score(m.scores, v.w)));
const RANK = TABLE.map(col => col.map(v => col.filter(o => o > v).length));

const X = (v: number) => 170 + ((v - 60) / 35) * 510;
const Y = (rank: number) => 76 + rank * 36;

/** Re-weights LiveBench's published suite scores live: the data never changes, the winner does. */
export default function Reweight() {
  const clock = useClock({ duration: 11000, loop: false });
  const pos = [1, 2, 3].reduce((n, k) => n + smooth(AT[k] - 0.13, AT[k] - 0.03, clock.t), 0);
  const a = Math.min(Math.floor(pos), 2);
  const f = pos - a;
  const view = VIEWS[Math.round(pos)];

  return (
    <MotionFigure
      clock={clock}
      heading="Nothing changes here except the weights"
      caption={`Scores from the LiveBench 2.0 release of 16 December 2026 (CC BY 4.0), re-weighted by me. Six of its models shown; the axis starts at 60. Suites: ${suites.join(', ').toLowerCase()}.`}
      phases={VIEWS.map((v, i) => ({ label: v.label, at: AT[i], from: i === 0 ? 0 : AT[i] - 0.08 }))}
    >
      <svg viewBox="0 0 720 312" className={styles.svg} role="img" aria-labelledby="rw-t rw-d">
        <title id="rw-t">LiveBench scores for six models under four different weightings</title>
        <desc id="rw-d">
          {VIEWS.map((v, k) =>
            `${v.label} (${v.note}): ${models.map((m, i) => ({ n: m.name, s: TABLE[k][i] })).sort((p, q) => q.s - p.s).map(r => `${r.n} ${r.s.toFixed(1)}`).join(', ')}.`,
          ).join(' ')}
        </desc>
        <text x={170} y={24} className={styles.sub} style={{ fill: 'var(--text-primary)', fontSize: 14 }}>{view.note}</text>
        {[60, 70, 80, 90].map(v => (
          <g key={v}>
            <line x1={X(v)} y1={52} x2={X(v)} y2={276} className={styles.axis} opacity={0.6} />
            <text x={X(v)} y={296} textAnchor="middle" className={styles.label}>{v}</text>
          </g>
        ))}
        {models.map((m, i) => {
          const v = lerp(TABLE[a][i], TABLE[a + 1][i], f);
          const y = Y(lerp(RANK[a][i], RANK[a + 1][i], f));
          const lead = RANK[Math.round(pos)][i] === 0;
          return (
            <g key={m.name}>
              <text x={154} y={y + 5} textAnchor="end" className={styles.sub}
                style={{ fill: 'var(--text-primary)', fontWeight: lead ? 600 : 400 }}>{m.name}</text>
              <line x1={X(60)} y1={y} x2={X(v)} y2={y} className={lead ? styles.trailAmber : styles.trailMuted} />
              <circle cx={X(v)} cy={y} r={7} className={lead ? styles.dotAmber : undefined}
                style={lead ? undefined : { fill: 'var(--text-tertiary)' }} />
              <text x={X(v) + 14} y={y + 5} className={styles.sub} style={{ fill: 'var(--text-primary)' }}>{v.toFixed(1)}</text>
            </g>
          );
        })}
      </svg>
    </MotionFigure>
  );
}
