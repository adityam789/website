'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, lerp, rng } from '../motion/math';
import styles from '../motion/Motion.module.css';

const N = 40; // writes per side
const SERVERS = 4;
const SW = 70;
const GAP = 12;
const BASE_Y = 260;
const MAX_H = 150;

/** Pre-drawn arrival times and spread-key targets, so every frame is reproducible. */
const WRITES = (() => {
  const r = rng(7);
  return Array.from({ length: N }, (_, i) => ({ at: (i / N) * 0.78, spread: Math.floor(r() * SERVERS) }));
})();

function Side({ x0, t, target, title, note, good }: {
  x0: number; t: number; target: (i: number) => number; title: string; note: string; good: boolean;
}) {
  const counts = Array(SERVERS).fill(0);
  const flying: { x: number; y: number }[] = [];
  WRITES.forEach((w, i) => {
    const s = target(i);
    const p = clamp((t - w.at) / 0.08);
    const sx = x0 + s * (SW + GAP) + SW / 2;
    if (p >= 1) counts[s]++;
    else if (p > 0) flying.push({ x: lerp(x0 + 170, sx, p), y: lerp(56, BASE_Y - 20, p) });
  });
  const width = SERVERS * SW + (SERVERS - 1) * GAP;
  return (
    <g>
      <text x={x0 + width / 2} y={24} textAnchor="middle" className={styles.title}>{title}</text>
      <circle cx={x0 + 170} cy={56} r={9} className={good ? styles.dotTeal : styles.dotAmber} opacity={0.35} />
      {flying.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={4} className={good ? styles.dotTeal : styles.dotAmber} />
      ))}
      {counts.map((c, s) => {
        const h = (c / N) * MAX_H;
        const x = x0 + s * (SW + GAP);
        const hot = !good && c > N * 0.5;
        return (
          <g key={s}>
            <rect x={x} y={BASE_Y - MAX_H} width={SW} height={MAX_H} rx={8} className={styles.panel} />
            {h > 0 && (
              <rect x={x + 6} y={BASE_Y - h} width={SW - 12} height={h} rx={4}
                className={good ? styles.barTeal : styles.barAmber} opacity={0.85} />
            )}
            <text x={x + SW / 2} y={BASE_Y + 18} textAnchor="middle" className={hot ? styles.labelAmber : styles.label}>
              server {s + 1}
            </text>
          </g>
        );
      })}
      <text x={x0 + width / 2} y={BASE_Y + 42} textAnchor="middle" className={good ? styles.labelTeal : styles.labelAmber}>
        {note}
      </text>
    </g>
  );
}

/** Time-first keys pile every insert onto the newest range; a spread-out key shares the load. */
export default function Hotspot() {
  const clock = useClock({ duration: 8000 });
  const t = clock.t;
  return (
    <MotionFigure
      clock={clock}
      heading="Every new write lands at the end"
      caption="Illustrative. Keys are stored sorted and cut into ranges, one range per server here. Left: the key starts with the event time, so each new event sorts after the last one. Right: the key starts with a random case id, so new events land anywhere."
    >
      <svg viewBox="0 0 720 320" className={styles.svg} role="img" aria-labelledby="hs-t hs-d">
        <title id="hs-t">A timestamp-first key creates a write hotspot</title>
        <desc id="hs-d">
          Forty inserts arrive on each side. With a key that starts with the timestamp, all forty land on server 4,
          which holds the newest key range, while servers 1 to 3 stay idle. With a key that starts with a random case
          id, the inserts are spread roughly evenly across all four servers.
        </desc>
        <Side x0={20} t={t} target={() => SERVERS - 1} title="Key: (EventTime, …)" note="one hot server, three idle" good={false} />
        <Side x0={384} t={t} target={i => WRITES[i].spread} title="Key: (CaseId, EventTime)" note="load spread across all four" good />
      </svg>
    </MotionFigure>
  );
}
