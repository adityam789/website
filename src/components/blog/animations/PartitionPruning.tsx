'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, lerp, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const X0 = 40;
const W = 640;
const CW = W / 12;
const Y = 120;
const H = 120;
const PHASES = [
  { label: 'one big table', at: 0.3, from: 0 },
  { label: 'partitioned by month', at: 0.63, from: 0.34 },
  { label: 'drop old data', at: 0.96, from: 0.67 },
];

/** Partition pruning (read one chunk) and retention (drop whole chunks). */
export default function PartitionPruning() {
  const clock = useClock({ duration: 10500 });
  const t = clock.t;
  const phase = PHASES.reduce((acc, p, i) => (t >= p.from ? i : acc), 0);
  const cut = phase === 0 ? 0 : smooth(0.36, 0.44, t);
  const scan = phase === 0 ? clamp((t - 0.04) / 0.24) : 0;
  const prune = phase === 1 ? smooth(0.46, 0.56, t) : phase === 2 ? 1 : 0;
  const drop = phase === 2 ? smooth(0.72, 0.86, t) : 0;

  const query = phase === 2 ? 'drop the Jan and Feb partitions' : "find events in March";
  const reads = phase === 0 ? `rows read: ${Math.round(scan * 100)}%` : phase === 1 ? 'chunks read: 1 of 12' : 'rows deleted one by one: 0';

  return (
    <MotionFigure
      clock={clock}
      heading="Skip the chunks that can't match"
      caption="Illustrative. Partitioning CaseEvents by month lets a March query open one chunk, and lets retention drop old months whole instead of deleting rows one at a time."
      phases={PHASES}
    >
      <svg viewBox="0 0 720 300" className={styles.svg} role="img" aria-labelledby="pp-t pp-d">
        <title id="pp-t">Partition pruning and partition drops</title>
        <desc id="pp-d">
          First, a query for March events scans the whole unpartitioned table. Second, the table is cut into twelve
          monthly partitions and the same query opens only the March partition. Third, the January and February
          partitions are dropped whole to remove old data.
        </desc>

        <text x={X0} y={44} className={styles.label}>query</text>
        <rect x={X0} y={54} width={300} height={30} rx={8} className={styles.chipTeal} />
        <text x={X0 + 14} y={74} className={styles.labelTeal}>{query}</text>
        <text x={X0 + W} y={74} textAnchor="end" className={phase === 1 ? styles.labelTeal : styles.labelAmber}>{reads}</text>

        {MONTHS.map((m, i) => {
          const gap = lerp(0, 6, cut);
          const x = X0 + i * CW + gap / 2;
          const w = CW - gap;
          const isMar = i === 2;
          const old = i < 2;
          let cls = styles.panel;
          let op = 1;
          if (phase === 0) {
            cls = (i + 1) / 12 <= scan ? styles.chipAmber : styles.panel;
          } else if (phase === 1) {
            cls = isMar ? styles.panelOn : styles.panel;
            op = isMar ? 1 : lerp(1, 0.3, prune);
          } else if (old) {
            cls = drop > 0.95 ? styles.ghost : styles.chipAmber;
            op = 1 - 0.6 * drop;
          }
          const dy = phase === 2 && old ? drop * 24 : 0;
          return (
            <g key={m} opacity={op} transform={`translate(0 ${dy})`}>
              <rect x={x} y={Y} width={w} height={H} rx={phase === 0 ? 2 : 8} className={cls} />
              {cut > 0.5 && (
                <text x={x + w / 2} y={Y + H + 20} textAnchor="middle" className={styles.label}>
                  {phase === 2 && old && drop > 0.95 ? 'gone' : m}
                </text>
              )}
            </g>
          );
        })}
        {phase === 0 && (
          <rect x={X0} y={Y} width={W} height={H} rx={10} fill="none" className={styles.axis} />
        )}
        <text x={X0} y={Y + H + 52} className={styles.sub}>
          {phase === 0
            ? 'No partitions: every row is read to find March.'
            : phase === 1
              ? 'Eleven chunks are pruned before any row is read.'
              : 'Retention is a metadata change: two chunks gone, no row-by-row delete.'}
        </text>
      </svg>
    </MotionFigure>
  );
}
