'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { lerp, smooth, type Pt } from '../motion/math';
import styles from '../motion/Motion.module.css';

/* ── left: one tree building one pyramid ── */
const PHARAOH: Pt = [170, 58];
const OVERSEERS: Pt[] = [[90, 110], [170, 110], [250, 110]];
const CREWS: Pt[] = Array.from({ length: 9 }, (_, i) => [50 + i * 30, 158]);
const ROWS = 5;
const BLOCK = 22;
const BLOCKS: { x: number; y: number; order: number }[] = (() => {
  const out: { x: number; y: number; order: number }[] = [];
  let order = 0;
  for (let r = 0; r < ROWS; r++) {
    const n = ROWS - r + 3;
    for (let k = 0; k < n; k++) {
      out.push({ x: 170 - (n * BLOCK) / 2 + k * BLOCK, y: 292 - (r + 1) * (BLOCK - 4), order: order++ });
    }
  }
  return out;
})();

/* ── right: a forest of company trees linked by a market nobody runs ── */
const TREES = [
  // `side` puts the label beside the root instead of above it, where market lines arrive.
  { name: 'mines', root: [430, 70] as Pt, side: 0 },
  { name: 'glass', root: [560, 60] as Pt, side: 0 },
  { name: 'chip fab', root: [440, 175] as Pt, side: -1 },
  { name: 'assembly', root: [580, 165] as Pt, side: 1 },
  { name: 'shipping', root: [500, 260] as Pt, side: -1 },
];
const LINKS: [number, number][] = [[0, 2], [1, 3], [2, 3], [0, 3], [3, 4]];
const PHONE: Pt = [660, 240];

function MiniTree({ root, name, side }: { root: Pt; name: string; side: number }) {
  const kids: Pt[] = [[root[0] - 20, root[1] + 26], [root[0], root[1] + 26], [root[0] + 20, root[1] + 26]];
  return (
    <g>
      {kids.map(k => (
        <line key={k[0]} x1={root[0]} y1={root[1]} x2={k[0]} y2={k[1]} className={styles.trailInk} style={{ strokeWidth: 1.2 }} opacity={0.6} />
      ))}
      <circle cx={root[0]} cy={root[1]} r={6} className={styles.car} />
      {kids.map(k => <circle key={`c${k[0]}`} cx={k[0]} cy={k[1]} r={3.5} className={styles.dotTeal} />)}
      {side === 0
        ? <text x={root[0]} y={root[1] - 12} textAnchor="middle" className={styles.label}>{name}</text>
        : <text x={root[0] + side * 12} y={root[1] + 4} textAnchor={side < 0 ? 'end' : 'start'} className={styles.label}>{name}</text>}
    </g>
  );
}

/** One hierarchy builds a monument; a network of hierarchies builds a phone. */
export default function TreeVsForest() {
  const clock = useClock({ duration: 9000 });
  const t = clock.t;
  const build = smooth(0.05, 0.8, t);
  const placed = Math.round(build * BLOCKS.length);
  const flowT = (t * 3) % 1;
  const phoneFill = smooth(0.2, 0.85, t);

  return (
    <MotionFigure
      clock={clock}
      heading="One tree vs. a forest that nobody runs"
      caption="Illustrative. Left: every instruction flows from one root. Right: each company is its own tree, but the links between them are a market, and no one sits above all of it."
    >
      <svg viewBox="0 0 720 320" className={styles.svg} role="img" aria-labelledby="tf-t tf-d">
        <title id="tf-t">The pyramid as one hierarchy, the iPhone as a network of hierarchies</title>
        <desc id="tf-d">
          Left: a pharaoh at the root, three overseers, nine work crews, and a stone pyramid that rises block by block.
          Right: five small company trees, labelled mines, glass, chip fab, assembly and shipping, joined by dashed market
          links. Parts flow along the links from mines and glass to the chip fab and assembly, then shipping, and a phone
          fills in at the end. There is no root above the whole network.
        </desc>

        <text x={170} y={24} textAnchor="middle" className={styles.title}>The pyramid</text>
        <text x={540} y={24} textAnchor="middle" className={styles.title}>The iPhone</text>
        <line x1={355} y1={40} x2={355} y2={312} className={`${styles.trailMuted} ${styles.dashed}`} opacity={0.5} />

        {/* left tree */}
        {OVERSEERS.map(o => (
          <line key={o[0]} x1={PHARAOH[0]} y1={PHARAOH[1]} x2={o[0]} y2={o[1]} className={styles.trailInk} style={{ strokeWidth: 1.4 }} />
        ))}
        {CREWS.map((c, i) => {
          const o = OVERSEERS[Math.floor(i / 3)];
          return <line key={c[0]} x1={o[0]} y1={o[1]} x2={c[0]} y2={c[1]} className={styles.trailInk} style={{ strokeWidth: 1.1 }} opacity={0.6} />;
        })}
        <circle cx={PHARAOH[0]} cy={PHARAOH[1]} r={10} className={styles.dotAmber} />
        <text x={PHARAOH[0] + 16} y={PHARAOH[1] + 4} className={styles.labelAmber}>pharaoh</text>
        {OVERSEERS.map(o => <circle key={`o${o[0]}`} cx={o[0]} cy={o[1]} r={6} className={styles.car} />)}
        {CREWS.map(c => <circle key={`c${c[0]}`} cx={c[0]} cy={c[1]} r={4} className={styles.dotTeal} />)}
        {BLOCKS.map(b => (
          <rect key={b.order} x={b.x + 1} y={b.y} width={BLOCK - 2} height={BLOCK - 6} rx={2}
            className={styles.chipAmber} opacity={b.order < placed ? 1 : 0.12} />
        ))}
        <text x={170} y={312} textAnchor="middle" className={styles.label}>one root, one plan, one monument</text>

        {/* right forest */}
        {LINKS.map(([u, v], i) => {
          const a = TREES[u].root;
          const b = TREES[v].root;
          const f = (flowT + i * 0.23) % 1;
          return (
            <g key={`${u}-${v}`}>
              <line x1={a[0]} y1={a[1] + 26} x2={b[0]} y2={b[1]} className={`${styles.trailTeal} ${styles.dashed}`} opacity={0.6} />
              <circle cx={lerp(a[0], b[0], f)} cy={lerp(a[1] + 26, b[1], f)} r={3.5} className={styles.dotAmber} />
            </g>
          );
        })}
        <line x1={TREES[4].root[0] + 20} y1={TREES[4].root[1] + 26} x2={PHONE[0] - 14} y2={PHONE[1]} className={`${styles.trailTeal} ${styles.dashed}`} opacity={0.6} />
        <circle cx={lerp(TREES[4].root[0] + 20, PHONE[0] - 14, flowT)} cy={lerp(TREES[4].root[1] + 26, PHONE[1], flowT)} r={3.5} className={styles.dotAmber} />
        {TREES.map(tr => <MiniTree key={tr.name} root={tr.root} name={tr.name} side={tr.side} />)}

        <rect x={PHONE[0] - 13} y={PHONE[1] - 24} width={26} height={48} rx={6} className={styles.chip} />
        <rect x={PHONE[0] - 13} y={PHONE[1] + 24 - 48 * phoneFill} width={26} height={48 * phoneFill} rx={6} className={styles.chipTeal} />
        <text x={PHONE[0]} y={PHONE[1] - 32} textAnchor="middle" className={styles.labelTeal}>phone</text>
        <text x={540} y={312} textAnchor="middle" className={styles.label}>many roots, no root above the market</text>
      </svg>
    </MotionFigure>
  );
}
