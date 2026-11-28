'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { lerp, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

const INDEXES = ['by case', 'by assignee', 'by type', 'by time', 'by status'];
const PHASES = [
  { label: 'no indexes', at: 0.3, from: 0, k: 0 },
  { label: '2 indexes', at: 0.63, from: 0.34, k: 2 },
  { label: '5 indexes', at: 0.96, from: 0.67, k: 5 },
];

const SRC = { x: 110, y: 160 };
const TABLE = { x: 440, y: 52 };
const idxPos = (i: number) => ({ x: 440, y: 112 + i * 44 });

/** One logical write becomes one physical write per index that covers the changed columns. */
export default function IndexFanout() {
  const clock = useClock({ duration: 10500 });
  const t = clock.t;
  const phase = PHASES.reduce((acc, p, i) => (t >= p.from ? i : acc), 0);
  const { k, from } = PHASES[phase];
  const travel = smooth(from + 0.04, from + 0.2, t);
  const landed = travel > 0.98;

  const targets = [TABLE, ...INDEXES.slice(0, k).map((_, i) => idxPos(i))];

  return (
    <MotionFigure
      clock={clock}
      heading="One event, many writes"
      caption="Illustrative. Each index is a sorted copy that has to stay correct, so inserting one CaseEvents row also writes one entry into every index on that table."
      phases={PHASES.map(({ label, at, from: f }) => ({ label, at, from: f }))}
    >
      <svg viewBox="0 0 720 340" className={styles.svg} role="img" aria-labelledby="if-t if-d">
        <title id="if-t">Write amplification from secondary indexes</title>
        <desc id="if-d">
          A single insert into the CaseEvents table. With no indexes it is one write. With two indexes it becomes
          three writes, and with five indexes it becomes six writes, one for the table and one for each index.
        </desc>

        <rect x={SRC.x - 70} y={SRC.y - 22} width={140} height={44} rx={10} className={styles.chipAmber} />
        <text x={SRC.x} y={SRC.y - 2} textAnchor="middle" className={styles.labelAmber}>INSERT</text>
        <text x={SRC.x} y={SRC.y + 13} textAnchor="middle" className={styles.label}>1 case event</text>

        {targets.map((p, i) => (
          <g key={i}>
            <line x1={SRC.x + 70} y1={SRC.y} x2={p.x} y2={p.y + 16} className={`${styles.trailMuted} ${styles.dashed}`} />
            {travel > 0 && !landed && (
              <circle cx={lerp(SRC.x + 70, p.x, travel)} cy={lerp(SRC.y, p.y + 16, travel)} r={5} className={styles.dotAmber} />
            )}
          </g>
        ))}

        <rect x={TABLE.x} y={TABLE.y} width={230} height={32} rx={8} className={landed ? styles.panelOn : styles.panel} />
        <text x={TABLE.x + 14} y={TABLE.y + 21} className={styles.sub}>CaseEvents (the row)</text>
        {INDEXES.map((name, i) => {
          const p = idxPos(i);
          const on = i < k;
          return (
            <g key={name} opacity={on ? 1 : 0.25}>
              <rect x={p.x} y={p.y} width={230} height={32} rx={8} className={on && landed ? styles.panelOn : styles.panel} />
              <text x={p.x + 14} y={p.y + 21} className={styles.sub}>index {name}</text>
            </g>
          );
        })}

        <text x={SRC.x - 70} y={250} className={styles.label}>physical writes</text>
        <text x={SRC.x - 70} y={290} className={styles.title} style={{ fontSize: 40 }}>{landed ? 1 + k : '…'}</text>
        <text x={SRC.x - 70} y={316} className={styles.label}>for one logical write</text>
      </svg>
    </MotionFigure>
  );
}
