'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { lerp, smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

const X0 = 40;
const X = (v: number) => X0 + v * 400;

/** KernelBench vs KernelBench-Verified: the best model's speedup before and after a fair baseline and hidden tests. */
export default function FairBaseline() {
  const clock = useClock({ duration: 5000, loop: false });
  const grow = smooth(0, 0.25, clock.t);
  const fix = smooth(0.5, 0.78, clock.t);
  const v = lerp(1.43 * grow, 0.88, fix);
  const under = v < 1 && fix > 0;

  return (
    <MotionFigure
      clock={clock}
      heading="Fix the baseline and the speedup becomes a slowdown"
      caption="GPT-5.5, the best model in the KernelBench-Verified paper (Zhang et al., 2026): geometric-mean speedup over PyTorch on the 250-problem Stanford KernelBench suite. This is not the kernelbench.com board."
      phases={[
        { label: 'original protocol', at: 0.4, from: 0 },
        { label: 'verified protocol', at: 0.95, from: 0.62 },
      ]}
    >
      <svg viewBox="0 0 720 170" className={styles.svg} role="img" aria-labelledby="bl-t bl-d">
        <title id="bl-t">Speedup over PyTorch under two protocols</title>
        <desc id="bl-d">
          Under the original KernelBench protocol the best model’s kernels average 1.43 times the speed of PyTorch. With a
          faster PyTorch baseline and hidden tests the same model averages 0.88 times, slower than PyTorch.
        </desc>
        <rect x={X0} y={58} width={Math.max(0, X(v) - X0)} height={44} rx={5} className={under ? styles.barAmber : styles.barTeal} />
        <text x={X(v) + (under ? 66 : 14)} y={89} className={styles.title} style={{ fontSize: 26 }}>{v.toFixed(2)}×</text>
        <line x1={X(1)} y1={36} x2={X(1)} y2={118} className={styles.curveInk} />
        <text x={X(1)} y={26} textAnchor="middle" className={styles.label}>PyTorch = 1×</text>
        <text x={X0} y={146} className={styles.sub} opacity={1 - smooth(0, 0.5, fix)}>
          Baseline without the GPU’s fast Tensor Cores; tests that only use positive inputs.
        </text>
        <text x={X0} y={146} className={styles.sub} opacity={smooth(0.5, 1, fix)}>
          Baseline with Tensor Cores switched on; hidden tests that include negative inputs.
        </text>
      </svg>
    </MotionFigure>
  );
}
