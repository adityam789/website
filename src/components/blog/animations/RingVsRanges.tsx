'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { lerp, rng, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

const PHASES = [
  { label: 'steady', at: 0.28, from: 0 },
  { label: 'add capacity', at: 0.62, from: 0.33 },
  { label: 'lose a server', at: 0.96, from: 0.67 },
];

/* ── left: consistent-hash ring ── */
const CX = 175;
const CY = 175;
const R = 105;
type Node = { name: string; deg: number };
const BASE: Node[] = [
  { name: 'A', deg: 20 },
  { name: 'B', deg: 110 },
  { name: 'C', deg: 200 },
  { name: 'D', deg: 290 },
];
const NODE_SETS: Node[][] = [
  BASE,
  [...BASE, { name: 'E', deg: 65 }],
  [...BASE.filter(n => n.name !== 'C'), { name: 'E', deg: 65 }],
];
const KEYS = (() => {
  const r = rng(11);
  return Array.from({ length: 28 }, () => r() * 360);
})();
const owner = (deg: number, nodes: Node[]) => {
  const sorted = [...nodes].sort((a, b) => a.deg - b.deg);
  return (sorted.find(n => n.deg >= deg) ?? sorted[0]).name;
};
const polar = (deg: number, r = R): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};

/* ── right: range splits assigned to servers ── */
type Split = { k: string; server: number; hot?: boolean };
const SPLIT_SETS: Split[][] = [
  [{ k: 'a–e', server: 0 }, { k: 'f–k', server: 1 }, { k: 'l–r', server: 1, hot: true }, { k: 's–z', server: 2 }],
  [{ k: 'a–e', server: 0 }, { k: 'f–k', server: 1 }, { k: 'l–n', server: 1 }, { k: 'o–r', server: 2 }, { k: 's–z', server: 2 }],
  [{ k: 'a–e', server: 0 }, { k: 'f–k', server: 0 }, { k: 'l–n', server: 2 }, { k: 'o–r', server: 2 }, { k: 's–z', server: 2 }],
];
const RX = 390;
const RW = 310;
const SERVER_X = [RX + 30, RX + RW / 2, RX + RW - 30];

/** Two ways to decide which machine owns a key: hash onto a ring, or cut the sorted keys into ranges. */
export default function RingVsRanges() {
  const clock = useClock({ duration: 12000 });
  const t = clock.t;
  const phase = PHASES.reduce((acc, p, i) => (t >= p.from ? i : acc), 0);
  const m = phase === 0 ? 1 : smooth(PHASES[phase].from + 0.03, PHASES[phase].from + 0.15, t);

  const nodes = NODE_SETS[phase];
  const prevNodes = NODE_SETS[Math.max(0, phase - 1)];
  const moved = KEYS.filter(k => owner(k, nodes) !== owner(k, prevNodes)).length;

  const splits = SPLIT_SETS[phase];
  const prevSplits = SPLIT_SETS[Math.max(0, phase - 1)];
  const sw = RW / splits.length;

  const ringNote = ['each key goes to the next server clockwise', `add E: ${moved} keys move, from one neighbour`, `lose C: its ${moved} keys go to the next server`][phase];
  const rangeNote = ['sorted key ranges, each owned by a server', 'hot range l–r splits; half moves to server 3', 'server 2 is gone: its splits are reassigned'][phase];

  return (
    <MotionFigure
      clock={clock}
      heading="Hash ring or sorted ranges"
      caption="Illustrative. Left: consistent hashing (Dynamo, Cassandra) places servers and keys on a ring. Right: range splits (Bigtable, Spanner) keep keys sorted and hand out contiguous ranges. In Spanner the split files live in shared, replicated storage, so reassigning a split moves responsibility, not bytes."
      phases={PHASES}
    >
      <svg viewBox="0 0 720 336" className={styles.svg} role="img" aria-labelledby="rr-t rr-d">
        <title id="rr-t">Consistent hashing ring versus range-based splits</title>
        <desc id="rr-d">
          Left: four servers sit on a hash ring and 28 keys are each owned by the next server clockwise. Adding server
          E moves only the keys between E and its neighbour. Removing server C hands its keys to the next server on the
          ring. Right: the sorted key space is cut into ranges owned by three servers. A hot range splits in two and
          half moves to another server. When server 2 is lost, its ranges are reassigned to the remaining servers while
          the data stays in shared storage.
        </desc>

        {/* ring */}
        <text x={CX} y={26} textAnchor="middle" className={styles.title}>Hash ring</text>
        <circle cx={CX} cy={CY} r={R} className={styles.ghost} />
        {KEYS.map((k, i) => {
          const changed = owner(k, nodes) !== owner(k, prevNodes);
          const [x, y] = polar(k, R);
          return <circle key={i} cx={x} cy={y} r={4} className={changed ? styles.dotTeal : styles.distData} opacity={changed ? lerp(0.4, 1, m) : 1} />;
        })}
        {BASE.concat({ name: 'E', deg: 65 }).map(n => {
          const present = nodes.some(x => x.name === n.name);
          const wasPresent = prevNodes.some(x => x.name === n.name);
          const op = present && wasPresent ? 1 : present ? m : wasPresent ? 1 - m : 0;
          if (op <= 0) return null;
          const [x, y] = polar(n.deg, R);
          const [lx, ly] = polar(n.deg, R + 24);
          const fresh = present && !wasPresent;
          return (
            <g key={n.name} opacity={op}>
              <rect x={x - 9} y={y - 9} width={18} height={18} rx={4} className={fresh ? styles.chipTeal : styles.chip} />
              <text x={lx} y={ly + 4} textAnchor="middle" className={fresh ? styles.labelTeal : styles.label}>{n.name}</text>
            </g>
          );
        })}
        <text x={CX} y={318} textAnchor="middle" className={styles.sub}>{ringNote}</text>

        {/* ranges */}
        <text x={RX + RW / 2} y={26} textAnchor="middle" className={styles.title}>Range splits</text>
        <text x={RX} y={62} className={styles.label}>sorted keys</text>
        {splits.map((s, i) => {
          const x = RX + i * sw;
          const prev = prevSplits.find(p => p.k === s.k);
          const fromX = prev ? SERVER_X[prev.server] : SERVER_X[s.server];
          const toX = lerp(fromX, SERVER_X[s.server], m);
          const movedHere = !prev || prev.server !== s.server;
          return (
            <g key={s.k}>
              <rect x={x + 2} y={72} width={sw - 4} height={34} rx={6}
                className={s.hot ? styles.chipAmber : movedHere && phase > 0 ? styles.chipTeal : styles.chip} />
              <text x={x + sw / 2} y={94} textAnchor="middle" className={s.hot ? styles.labelAmber : styles.label}>{s.k}</text>
              <line x1={x + sw / 2} y1={106} x2={toX} y2={186}
                className={movedHere && phase > 0 ? styles.trailTeal : styles.trailMuted} />
            </g>
          );
        })}
        {SERVER_X.map((x, i) => {
          const dead = phase === 2 && i === 1;
          return (
            <g key={i} opacity={dead ? lerp(1, 0.3, m) : 1}>
              <rect x={x - 34} y={186} width={68} height={32} rx={8} className={dead ? styles.chipAmber : styles.panel} />
              <text x={x} y={206} textAnchor="middle" className={dead ? styles.labelAmber : styles.label}>server {i + 1}</text>
            </g>
          );
        })}
        <rect x={RX} y={244} width={RW} height={30} rx={8} className={styles.panel} />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={RX + 12 + i * 29.5} y={252} width={22} height={14} rx={3} className={styles.distData} />
        ))}
        <text x={RX + RW / 2} y={292} textAnchor="middle" className={styles.label}>shared replicated storage: nothing copied</text>
        <text x={RX + RW / 2} y={318} textAnchor="middle" className={styles.sub}>{rangeNote}</text>
      </svg>
    </MotionFigure>
  );
}
