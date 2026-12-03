'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, lerp, rng, smooth, type Pt } from '../motion/math';
import styles from '../motion/Motion.module.css';

/* One org: a director, 2 VPs, 4 managers, 8 engineers. Index 0 is the root. */
const PARENT = [-1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6];
const LABEL: Record<number, string> = { 0: 'director', 1: 'VP', 2: 'VP' };
const ENGINEER = 9; // the engineer who knows the feature
const PATH_DOWN = [0, 1, 4, 9]; // director → VP → manager → engineer

const TREE: Pt[] = (() => {
  const pos: Pt[] = [];
  const levelY = [64, 132, 200, 268];
  const depth = (i: number): number => (PARENT[i] < 0 ? 0 : depth(PARENT[i]) + 1);
  const perLevel: number[][] = [[], [], [], []];
  PARENT.forEach((_, i) => perLevel[depth(i)].push(i));
  perLevel.forEach((ids, d) => {
    ids.forEach((id, k) => {
      pos[id] = [40 + ((k + 0.5) / ids.length) * 440, levelY[d]];
    });
  });
  return pos;
})();

/** The same people, as they look day to day: a loose web, no obvious top. */
const WEB: Pt[] = (() => {
  const r = rng(7);
  return TREE.map(([x, y]) => [clamp(x + (r() - 0.5) * 150, 40, 480), clamp(170 + (y - 170) * 0.35 + (r() - 0.5) * 110, 50, 290)]);
})();

/** Influence: who talks to whom, across teams and up the chain. */
const INFLUENCE: [number, number][] = [
  [7, 10], [8, 12], [9, 13], [10, 14], [11, 6], [12, 3], [7, 2], [14, 9], [13, 4], [8, 11], [5, 4], [3, 6],
];

const PHASES = [
  { label: 'up close: influence', at: 0.28, from: 0 },
  { label: 'zoom out: authority', at: 0.62, from: 0.33 },
  { label: 'the cycles', at: 0.96, from: 0.67 },
];
const NOTES = [
  ['Day to day it’s a web.', 'Engineers talk across teams;', 'the one closest to the system', 'often knows the most.'],
  ['Ask who decides, and the', 'web drops away. A sunset', 'travels down a path the', 'engineer was never on.'],
  ['Some graphs loop back on', 'purpose: boards, votes,', 'checks. And anyone can', 'walk away: a veto,', 'not steering.'],
];

/** Influence is a network; authority is a tree; the cycles are what keep the root honest. */
export default function NetworkVsTree() {
  const clock = useClock({ duration: 13000 });
  const t = clock.t;
  const phase = PHASES.reduce((acc, p, i) => (t >= p.from ? i : acc), 0);
  const toTree = smooth(0.36, 0.5, t);
  const influence = 1 - smooth(0.36, 0.48, t);
  const pulse = clamp((t - 0.5) / 0.12) * (PATH_DOWN.length - 1);
  const cycles = smooth(0.7, 0.8, t);
  const pos = TREE.map((p, i): Pt => [lerp(WEB[i][0], p[0], toTree), lerp(WEB[i][1], p[1], toTree)]);
  const seg = Math.min(PATH_DOWN.length - 2, Math.floor(pulse));
  const a = pos[PATH_DOWN[seg]];
  const b = pos[PATH_DOWN[seg + 1]];
  const f = pulse - seg;
  const dot: Pt = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  const sunsetDone = t >= 0.62;

  return (
    <MotionFigure
      clock={clock}
      heading="Up close it’s a network. From far away it’s a tree."
      caption="Illustrative org chart, not a real company. Teal lines are influence (who talks to whom); ink lines are authority (who can say no)."
      phases={PHASES}
    >
      <svg viewBox="0 0 720 330" className={styles.svg} role="img" aria-labelledby="nt-t nt-d">
        <title id="nt-t">Influence forms a network, authority forms a tree</title>
        <desc id="nt-d">
          Fifteen people in one organisation. First they appear as a loose web of teal influence lines across teams.
          Then the influence lines fade and the same people snap into a tree with a director at the root; a sunset
          decision travels from the director down to the engineer who built the feature. Finally, dashed loops appear:
          the leaves elect or own shares that reach the board above the director, and engineers can walk away.
        </desc>

        {/* authority edges */}
        {PARENT.map((p, i) => p >= 0 && (
          <line key={`a${i}`} x1={pos[p][0]} y1={pos[p][1]} x2={pos[i][0]} y2={pos[i][1]}
            className={styles.trailInk} style={{ strokeWidth: 1.6 }} opacity={0.15 + 0.75 * toTree} />
        ))}
        {/* influence edges */}
        {influence > 0.01 && INFLUENCE.map(([u, v]) => (
          <line key={`i${u}-${v}`} x1={pos[u][0]} y1={pos[u][1]} x2={pos[v][0]} y2={pos[v][1]}
            className={styles.trailTeal} opacity={0.85 * influence} />
        ))}

        {/* cycles: shareholders/voters above the root, fed by the leaves */}
        {cycles > 0 && (
          <g opacity={cycles}>
            <rect x={210} y={14} width={100} height={22} rx={11} className={styles.chipAmber} />
            <text x={260} y={29} textAnchor="middle" className={styles.labelAmber}>board / voters</text>
            <line x1={260} y1={36} x2={pos[0][0]} y2={pos[0][1] - 10} className={`${styles.trailAmber} ${styles.dashed}`} />
            <path d={`M${pos[14][0] + 10} ${pos[14][1]} C 520 260, 520 25, 310 25`} className={`${styles.trailAmber} ${styles.dashed}`} />
            <text x={504} y={214} className={styles.labelAmber}>shares, votes</text>
            {[7, 11].map(i => (
              <g key={i}>
                <line x1={pos[i][0]} y1={pos[i][1] + 8} x2={pos[i][0] - 14} y2={pos[i][1] + 34} className={`${styles.trailAmber} ${styles.dashed}`} />
              </g>
            ))}
            <text x={pos[7][0] - 30} y={318} className={styles.labelAmber}>walk away</text>
          </g>
        )}

        {/* the sunset travelling down */}
        {t > 0.5 && t < 0.64 && <circle cx={dot[0]} cy={dot[1]} r={6} className={styles.dotAmber} />}

        {pos.map((p, i) => {
          const isRoot = i === 0;
          const isEng = i === ENGINEER;
          const hit = isEng && sunsetDone;
          return (
            <g key={i}>
              <circle cx={p[0]} cy={p[1]} r={isRoot ? 10 : 7}
                className={hit ? styles.dotAmber : isRoot && toTree > 0.5 ? styles.car : styles.dotTeal}
                opacity={isRoot || isEng ? 1 : 0.85} />
              {LABEL[i] && toTree > 0.6 && (
                <text x={p[0] + 14} y={p[1] + 4} className={styles.label}>{LABEL[i]}</text>
              )}
              {isEng && (
                <text x={p[0]} y={p[1] + 24} textAnchor="middle" className={hit ? styles.labelAmber : styles.labelTeal}>
                  {hit ? 'feature sunset' : 'knows the feature'}
                </text>
              )}
            </g>
          );
        })}

        <text x={548} y={60} className={styles.label}>step {phase + 1} of 3</text>
        {NOTES[phase].map((line, i) => (
          <text key={line} x={548} y={88 + i * 20} className={styles.sub}>{line}</text>
        ))}
      </svg>
    </MotionFigure>
  );
}
