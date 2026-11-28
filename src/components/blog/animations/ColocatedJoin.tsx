'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, lerp, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

type P = [number, number];
const HOPS: { from: P; to: P; at: number }[] = [
  { from: [110, 120], to: [110, 250], at: 0.08 },
  { from: [110, 250], to: [110, 120], at: 0.2 },
  { from: [110, 120], to: [270, 250], at: 0.32 },
  { from: [270, 250], to: [110, 120], at: 0.44 },
];

function Server({ x, y, w, h, label }: { x: number; y: number; w: number; h: number; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} className={styles.panel} />
      <text x={x + 12} y={y + 18} className={styles.label}>{label}</text>
    </g>
  );
}

function Row({ x, y, text, on, amber }: { x: number; y: number; text: string; on: boolean; amber?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={120} height={22} rx={5} className={on ? (amber ? styles.chipAmber : styles.chipTeal) : styles.chip} />
      <text x={x + 10} y={y + 15} className={on ? (amber ? styles.labelAmber : styles.labelTeal) : styles.label}>{text}</text>
    </g>
  );
}

/** Joining a case to its documents: across machines, or inside one interleaved split. */
export default function ColocatedJoin() {
  const clock = useClock({ duration: 8000 });
  const t = clock.t;
  const done = HOPS.filter(h => t >= h.at + 0.1).length;
  const localRead = smooth(0.1, 0.4, t);

  return (
    <MotionFigure
      clock={clock}
      heading="Same join, different address"
      caption="Illustrative. Left: Documents is its own table, so a case's documents can sit on other servers and the join waits on the network. Right: Documents is interleaved in Cases, so a case and its documents are stored together and the join is one local read."
    >
      <svg viewBox="0 0 720 330" className={styles.svg} role="img" aria-labelledby="cj-t cj-d">
        <title id="cj-t">Cross-shard join versus a co-located interleaved join</title>
        <desc id="cj-d">
          On the left, case 42 lives on server 1 and its two documents live on servers 2 and 3, so the join makes four
          network trips. On the right, case 42 and its documents are stored next to each other in one split on one
          server, so the join reads them in one pass with no network trips.
        </desc>

        <text x={185} y={26} textAnchor="middle" className={styles.title}>Separate tables</text>
        <Server x={40} y={60} w={140} h={90} label="server 1" />
        <Server x={40} y={210} w={140} h={80} label="server 2" />
        <Server x={200} y={210} w={140} h={80} label="server 3" />
        <Row x={50} y={100} text="case 42" on amber />
        <Row x={50} y={250} text="doc 42-a" on={done >= 2} amber />
        <Row x={210} y={250} text="doc 42-b" on={done >= 4} amber />
        {HOPS.map((h, i) => {
          const p = clamp((t - h.at) / 0.1);
          return (
            <g key={i}>
              <line x1={h.from[0] + (i % 2 ? 6 : -6)} y1={h.from[1]} x2={h.to[0] + (i % 2 ? 6 : -6)} y2={h.to[1]}
                className={`${styles.trailMuted} ${styles.dashed}`} opacity={0.6} />
              {p > 0 && p < 1 && (
                <circle cx={lerp(h.from[0], h.to[0], p) + (i % 2 ? 6 : -6)} cy={lerp(h.from[1], h.to[1], p)} r={5} className={styles.dotAmber} />
              )}
            </g>
          );
        })}
        <text x={200} y={110} className={styles.labelAmber}>network trips: {done}</text>

        <text x={545} y={26} textAnchor="middle" className={styles.title}>Interleaved</text>
        <Server x={420} y={60} w={250} h={230} label="server 1 · one split" />
        {['case 42', 'doc 42-a', 'doc 42-b'].map((r, i) => (
          <Row key={r} x={440 + (i ? 20 : 0)} y={100 + i * 30} text={r} on={localRead > (i + 0.5) / 3} />
        ))}
        <Row x={440} y={200} text="case 43" on={false} />
        <Row x={460} y={230} text="doc 43-a" on={false} />
        <line x1={428} y1={100} x2={428} y2={100 + localRead * 82} className={styles.trailTeal} style={{ strokeWidth: 3 }} />
        <text x={440} y={278} className={styles.labelTeal}>network trips: 0 · one sorted read</text>
      </svg>
    </MotionFigure>
  );
}
