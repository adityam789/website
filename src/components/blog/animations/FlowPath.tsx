'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, gauss, lerp, rng, smooth, type Pt } from '../motion/math';
import styles from '../motion/Motion.module.css';

const SHIFT = 3.16;
const STEPS = 12;
const X0: Pt = [150, 128];
const EPS: Pt = [586, 196];
const S0: Pt = [604, 96]; // a fresh noise sample
const S1: Pt = [126, 192]; // where it lands: a new latent
const C: Pt = [380, 44];

const cloud = (seed: number, cx: number, cy: number, sx: number, sy: number, n: number): Pt[] => {
  const r = rng(seed);
  return Array.from({ length: n }, () => [cx + gauss(r) * sx, cy + gauss(r) * sy] as Pt);
};
const DATA = cloud(11, 140, 160, 26, 30, 28);
const NOISE = cloud(29, 592, 160, 30, 30, 44);

const bez = (p: number): Pt => [
  (1 - p) ** 2 * S0[0] + 2 * (1 - p) * p * C[0] + p ** 2 * S1[0],
  (1 - p) ** 2 * S0[1] + 2 * (1 - p) * p * C[1] + p ** 2 * S1[1],
];
/** Shifted timestep for step k: uniform in t, then pushed toward the noisy end (more small steps early). */
const tAt = (k: number) => {
  const u = 1 - k / STEPS;
  return (SHIFT * u) / (1 + (SHIFT - 1) * u);
};
const PTS: Pt[] = Array.from({ length: STEPS + 1 }, (_, k) => bez(1 - tAt(k)));

function Arrow({ from, to, cls, fill }: { from: Pt; to: Pt; cls: string; fill: string }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const b: Pt = [to[0] - ux * 9, to[1] - uy * 9];
  const head = `${to[0]},${to[1]} ${b[0] - uy * 4.5},${b[1] + ux * 4.5} ${b[0] + uy * 4.5},${b[1] - ux * 4.5}`;
  return (
    <g>
      <line x1={from[0]} y1={from[1]} x2={b[0]} y2={b[1]} className={cls} />
      <polygon points={head} style={{ fill }} />
    </g>
  );
}

/** Flow matching in a 2-D sketch: training draws a straight line, sampling walks it backwards in 12 Euler steps. */
export default function FlowPath() {
  const clock = useClock({ duration: 9000 });
  const { t } = clock;
  const s = smooth(0.04, 0.26, t); // training: slide along the line
  const z: Pt = [lerp(X0[0], EPS[0], s), lerp(X0[1], EPS[1], s)];
  const genT = clamp((t - 0.46) / 0.44);
  const k = Math.floor(genT * STEPS + 1e-6);
  const gen = t >= 0.44;
  const cur = PTS[Math.min(k, STEPS)];
  const v = [EPS[0] - X0[0], EPS[1] - X0[1]];
  const vl = Math.hypot(v[0], v[1]);

  return (
    <MotionFigure
      clock={clock}
      heading="Velocity is a direction to walk, not a gradient"
      caption="Illustrative 2-D sketch; a real latent has 16 × 128 × 128 = 262,144 dimensions. The shifted schedule puts small steps at the noisy end, where the layout gets decided, and big ones at the end."
      phases={[
        { label: 'Train: a straight line', at: 0.36, from: 0 },
        { label: 'Generate: 12 Euler steps', at: 0.98, from: 0.44 },
      ]}
    >
      <svg viewBox="0 0 720 300" className={styles.svg} role="img" aria-labelledby="fp-t fp-d">
        <title id="fp-t">Flow matching: training on a straight line, sampling with Euler steps</title>
        <desc id="fp-d">
          On the left is a cluster of real image latents, on the right a cloud of Gaussian noise. In training, one real latent
          and one noise sample are joined by a straight line; a point slides along it, and the model learns the velocity, the
          direction from the real latent toward the noise. In generation, a new noise sample walks back toward the data in
          twelve Euler steps, small at first and larger near the end, and lands on a new image latent.
        </desc>

        {DATA.map((p, i) => <circle key={`d${i}`} cx={p[0]} cy={p[1]} r={3} className={styles.distData} />)}
        {NOISE.map((p, i) => <circle key={`n${i}`} cx={p[0]} cy={p[1]} r={2.4} className={styles.distData} opacity={0.55} />)}
        <text x={140} y={262} textAnchor="middle" className={styles.label}>real image latents (x₀)</text>
        <text x={592} y={262} textAnchor="middle" className={styles.label}>noise ε ~ N(0, I)</text>

        {/* training */}
        <g opacity={gen ? 0.3 : 1}>
          <line x1={X0[0]} y1={X0[1]} x2={lerp(X0[0], EPS[0], s)} y2={lerp(X0[1], EPS[1], s)} className={`${styles.trailInk} ${styles.dashed}`} />
          <circle cx={X0[0]} cy={X0[1]} r={5} className={styles.dotTeal} />
          <circle cx={EPS[0]} cy={EPS[1]} r={5} style={{ fill: 'var(--text-primary)' }} />
          <circle cx={z[0]} cy={z[1]} r={5.5} className={styles.dotAmber} />
          {s > 0.25 && (
            <Arrow from={z} to={[z[0] + (v[0] / vl) * 62, z[1] + (v[1] / vl) * 62]} cls={styles.trailAmber} fill="var(--accent)" />
          )}
          <text x={20} y={26} className={styles.labelAmber}>training: z_t = (1 − t)·x₀ + t·ε</text>
          <text x={20} y={42} className={styles.label}>target velocity v = ε − x₀ (the line&apos;s direction)</text>
        </g>

        {/* generation */}
        {gen && (
          <g>
            <path d={PTS.slice(0, k + 1).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')} className={styles.trailTeal} />
            {PTS.slice(0, k + 1).map((p, i) => <circle key={`s${i}`} cx={p[0]} cy={p[1]} r={3.4} className={styles.dotTeal} />)}
            {k < STEPS && <Arrow from={cur} to={PTS[k + 1]} cls={styles.trailAmber} fill="var(--accent)" />}
            <text x={430} y={26} className={styles.labelTeal}>generating: z ← z − Δt·v, 12 times</text>
            <text x={430} y={42} className={styles.label}>
              step {Math.min(k, STEPS)} / 12 · t = {tAt(Math.min(k, STEPS)).toFixed(2)}
            </text>
            {k >= STEPS && <text x={S1[0]} y={S1[1] + 22} textAnchor="middle" className={styles.labelTeal}>a new latent</text>}
          </g>
        )}
      </svg>
    </MotionFigure>
  );
}
