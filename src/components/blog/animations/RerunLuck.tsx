'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { rng } from '../motion/math';
import styles from '../motion/Motion.module.css';

const P_GOOD = 0.85;
const P_WEAK = 0.8;
const RUNS = 100;

/** Exact chance that each model scores higher, for n independent pass/fail tasks. */
function odds(n: number) {
  const pmf = (p: number) => {
    const out: number[] = [];
    let lg = n * Math.log(1 - p);
    for (let k = 0; k <= n; k++) {
      out.push(Math.exp(lg));
      lg += Math.log((n - k) / (k + 1)) + Math.log(p / (1 - p));
    }
    return out;
  };
  const a = pmf(P_GOOD);
  const b = pmf(P_WEAK);
  let below = 0;
  let good = 0;
  let tie = 0;
  a.forEach((pa, k) => {
    good += pa * below;
    tie += pa * b[k];
    below += b[k];
  });
  return { good, tie, weak: 1 - good - tie };
}

function simulate(n: number, seed: number) {
  const r = rng(seed);
  const pass = (p: number) => Array.from({ length: n }, () => r() < p).filter(Boolean).length;
  return Array.from({ length: RUNS }, () => Math.sign(pass(P_GOOD) - pass(P_WEAK)));
}

const pct = (v: number) => (v < 0.01 ? 'under 1%' : `${Math.round(v * 100)}%`);
const ROWS = [22, 200, 1000].map((n, i) => ({ n, runs: simulate(n, 11 + i), odds: odds(n) }));

/** Simulated reruns of a benchmark: how often a small task set crowns the weaker model. */
export default function RerunLuck() {
  const clock = useClock({ duration: 7000, loop: false });
  const shown = Math.floor(Math.min(1, clock.t / 0.88) * RUNS);

  return (
    <MotionFigure
      clock={clock}
      heading="Run a small benchmark again and the winner can change"
      caption="Simulated, not leaderboard data. One model truly passes 85% of tasks, the other 80%. Each square is one full rerun; percentages on the right are exact binomial odds, assuming independent pass/fail tasks."
    >
      <svg viewBox="0 0 720 300" className={styles.svg} role="img" aria-labelledby="rl-t rl-d">
        <title id="rl-t">How often the weaker model wins, by number of tasks</title>
        <desc id="rl-d">
          {ROWS.map(r => `With ${r.n} tasks the weaker model scores higher ${pct(r.odds.weak)} of the time and the two tie ${pct(r.odds.tie)} of the time.`).join(' ')}
        </desc>
        <g transform="translate(150 14)">
          <rect x={0} y={0} width={10} height={10} rx={2} className={styles.barTeal} />
          <text x={16} y={9.5} className={styles.label}>better model wins</text>
          <rect x={150} y={0} width={10} height={10} rx={2} className={styles.distData} />
          <text x={166} y={9.5} className={styles.label}>tie</text>
          <rect x={210} y={0} width={10} height={10} rx={2} className={styles.barAmber} />
          <text x={226} y={9.5} className={styles.label}>weaker model wins</text>
        </g>
        {ROWS.map((r, ri) => {
          const y = 56 + ri * 82;
          return (
            <g key={r.n}>
              <text x={20} y={y + 26} className={styles.title}>{r.n.toLocaleString('en-US')} tasks</text>
              {r.runs.slice(0, shown).map((v, i) => (
                <rect key={i} x={150 + (i % 25) * 16} y={y + Math.floor(i / 25) * 14} width={13} height={11} rx={2}
                  className={v > 0 ? styles.barTeal : v < 0 ? styles.barAmber : styles.distData} />
              ))}
              <text x={574} y={y + 24} className={styles.title}>{pct(r.odds.weak)}</text>
              <text x={574} y={y + 43} className={styles.label}>wrong winner</text>
            </g>
          );
        })}
      </svg>
    </MotionFigure>
  );
}
