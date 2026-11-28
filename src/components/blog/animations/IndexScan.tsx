'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

const ROWS = 32;
const MATCH = new Set([7, 19, 26]); // Priya's open cases, scattered through the table
const COLS = 4;
const RW = 64;
const RH = 22;
const TX = 30;
const TY = 70;

/** Leaf ranges of a tiny B-tree; the path to "Priya" is root → node 1 → leaf 2. */
const LEAVES = ['A–C', 'D–H', 'I–M', 'N–P', 'Q–S', 'T–Z'];

/** A full scan reads every row; an index walks a few sorted levels and reads only the matches. */
export default function IndexScan() {
  const clock = useClock({ duration: 9000 });
  const t = clock.t;
  const scanned = Math.round(clamp(t / 0.8) * ROWS);
  const s1 = smooth(0.05, 0.14, t);
  const s2 = smooth(0.14, 0.23, t);
  const s3 = smooth(0.23, 0.32, t);
  const fetched = t > 0.36 ? 3 : 0;
  const indexReads = Math.round(s1 + s2 + s3) + fetched;

  const root = { x: 539, y: 84 };
  const mids = [
    { x: 452, y: 150 },
    { x: 626, y: 150 },
  ];
  const leaves = LEAVES.map((l, i) => ({ l, x: 370 + i * 58, y: 214 }));
  const onPath = (i: number) => i === 3;

  return (
    <MotionFigure
      clock={clock}
      heading="Read everything, or walk the sorted copy"
      caption="Illustrative. Left: with no index, every row is read and checked. Right: a B-tree index on assignee narrows the search level by level, then fetches only the three matching rows."
    >
      <svg viewBox="0 0 720 296" className={styles.svg} role="img" aria-labelledby="is-t is-d">
        <title id="is-t">Full table scan versus an index lookup</title>
        <desc id="is-d">
          On the left, 32 table rows are read one by one to find three matching cases. On the right, an index lookup
          goes from the root of a B-tree to one branch and one leaf, then reads only the three matching rows, for about
          six reads in total instead of 32.
        </desc>

        <text x={TX + (COLS * RW) / 2} y={26} textAnchor="middle" className={styles.title}>Full scan</text>
        <text x={539} y={26} textAnchor="middle" className={styles.title}>Index on assignee</text>

        {Array.from({ length: ROWS }, (_, i) => {
          const c = i % COLS;
          const r = Math.floor(i / COLS);
          const read = i < scanned;
          const hit = read && MATCH.has(i);
          return (
            <rect
              key={i}
              x={TX + c * RW}
              y={TY + r * RH * 1.05}
              width={RW - 6}
              height={RH - 6}
              rx={4}
              className={hit ? styles.chipAmber : read ? styles.panelOn : styles.chip}
            />
          );
        })}
        <text x={TX} y={TY - 14} className={styles.label}>Cases table, 32 rows</text>
        <text x={TX} y={TY + 8 * RH * 1.05 + 20} className={styles.labelAmber}>rows read: {scanned}</text>

        {/* B-tree */}
        <text x={370} y={TY - 14} className={styles.label}>sorted by assignee</text>
        {mids.map((m, i) => (
          <line key={i} x1={root.x} y1={root.y + 14} x2={m.x} y2={m.y - 14}
            className={i === 1 && s1 > 0.5 ? styles.trailTeal : styles.axis} />
        ))}
        {leaves.map((lf, i) => {
          const parent = mids[i < 3 ? 0 : 1];
          return (
            <line key={lf.l} x1={parent.x} y1={parent.y + 14} x2={lf.x + 22} y2={lf.y - 12}
              className={onPath(i) && s2 > 0.5 ? styles.trailTeal : styles.axis} />
          );
        })}
        <rect x={root.x - 40} y={root.y - 14} width={80} height={28} rx={6} className={s1 > 0 ? styles.panelOn : styles.panel} />
        <text x={root.x} y={root.y + 4} textAnchor="middle" className={styles.label}>root</text>
        {mids.map((m, i) => (
          <g key={i}>
            <rect x={m.x - 40} y={m.y - 14} width={80} height={28} rx={6}
              className={i === 1 && s2 > 0 ? styles.panelOn : styles.panel} />
            <text x={m.x} y={m.y + 4} textAnchor="middle" className={styles.label}>{i === 0 ? 'A–M' : 'N–Z'}</text>
          </g>
        ))}
        {leaves.map((lf, i) => (
          <g key={lf.l}>
            <rect x={lf.x} y={lf.y - 12} width={48} height={24} rx={5}
              className={onPath(i) && s3 > 0 ? styles.panelOn : styles.chip} />
            <text x={lf.x + 24} y={lf.y + 4} textAnchor="middle" className={styles.label}>{lf.l}</text>
          </g>
        ))}
        {/* fetch the three matching rows */}
        {[0, 1, 2].map(k => (
          <rect key={k} x={480 + k * 30} y={262} width={22} height={16} rx={4}
            className={fetched ? styles.chipAmber : styles.chip} opacity={fetched ? 1 : 0.4} />
        ))}
        {fetched > 0 && <text x={578} y={274} className={styles.labelAmber}>3 rows fetched</text>}
        <text x={370} y={TY + 8 * RH * 1.05 + 20} className={styles.labelTeal}>reads: {indexReads}</text>
      </svg>
    </MotionFigure>
  );
}
