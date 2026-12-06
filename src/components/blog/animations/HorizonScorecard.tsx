'use client';

import data from '../../../data/valuation-horizons.json';
import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

type Cell = { main: string; sub: string; tone: 'good' | 'warn' | 'mid' | 'none' };

const fmtG = (v: number | null) => (v == null ? null : `${v > 0 ? '+' : ''}${v.toFixed(1)}%/yr`);
const H = ['1y', '3y', '10y'] as const;

function row(c: { epsGrowth: object; peg2025: object }, startsInLoss: boolean): Cell[] {
  return H.map(h => {
    const gr = (c.epsGrowth as unknown as Record<string, number | null>)[h];
    const peg = (c.peg2025 as unknown as Record<string, number | null>)[h];
    if (gr == null) return { main: 'n/a', sub: startsInLoss ? 'starts at a loss' : 'no growth rate', tone: 'none' };
    if (peg == null) return { main: fmtG(gr)!, sub: 'no PEG: EPS fell', tone: 'warn' };
    return { main: fmtG(gr)!, sub: `PEG ${peg.toFixed(2)}`, tone: peg <= 1 ? 'good' : peg <= 2 ? 'mid' : 'warn' };
  });
}

const ROWS = [
  { name: 'Alphabet', note: `P/E ${data.googl.pe2025}`, cells: row(data.googl, false) },
  { name: 'Tesla', note: `P/E ${data.tsla.pe2025}`, cells: row(data.tsla, true) },
  { name: 'NVIDIA', note: `P/E ${data.nvda.pe2025}`, cells: row(data.nvda, false) },
];

/** EPS growth and PEG for each company at three horizons; one column at a time. */
export default function HorizonScorecard() {
  const clock = useClock({ duration: 6000, loop: false });
  const col = (k: number) => smooth(0.1 + k * 0.25, 0.25 + k * 0.25, clock.t);

  return (
    <MotionFigure
      clock={clock}
      heading="Same formula, three horizons, three different answers"
      caption="Annualised diluted EPS growth to the latest fiscal year (1y; 3y; 10y = ten fiscal years, nine years of growth; NVIDIA’s run FY2017–FY2026), and PEG = latest P/E ÷ that growth rate. PEG is undefined when growth is negative or starts from a loss. Computed from 10-K data; see the data note below."
    >
      <svg viewBox="0 0 720 290" className={styles.svg} role="img" aria-labelledby="hs-t hs-d">
        <title id="hs-t">EPS growth and PEG at 1, 3 and 10 years for Alphabet, Tesla and NVIDIA</title>
        <desc id="hs-d">
          Alphabet: EPS growth of 34.5 percent over one year, 33.3 percent a year over three years and 25.6 percent a
          year over ten years, giving PEG ratios of 0.84, 0.87 and 1.13 at a P/E of 28.9. Tesla: EPS fell 47 percent over
          one year and 33 percent a year over three years, so PEG is undefined, and the ten-year window starts in a loss.
          NVIDIA: EPS growth of 66.7 percent over one year, 204 percent a year over three years and 61.9 percent a year
          over ten years, giving PEG ratios of 0.59, 0.19 and 0.63 at a P/E of 39.
        </desc>

        {H.map((h, k) => (
          <text key={h} x={250 + k * 160} y={28} textAnchor="middle" className={styles.title} style={{ fontSize: 18 }}>
            {h === '1y' ? '1 year' : h === '3y' ? '3 years' : '10 years'}
          </text>
        ))}
        {ROWS.map((r, ri) => {
          const y = 52 + ri * 76;
          return (
            <g key={r.name}>
              <text x={20} y={y + 30} className={styles.title} style={{ fontSize: 18 }}>{r.name}</text>
              <text x={20} y={y + 50} className={styles.label}>{r.note}</text>
              {r.cells.map((c, k) => {
                const x = 180 + k * 160;
                const o = col(k);
                const cls = c.tone === 'good' ? styles.panelOn : c.tone === 'warn' ? styles.chipAmber : styles.panel;
                return (
                  <g key={k} opacity={0.15 + 0.85 * o}>
                    <rect x={x} y={y} width={140} height={62} rx={10} className={cls} />
                    <text x={x + 70} y={y + 27} textAnchor="middle" className={styles.sub} style={{ fill: 'var(--text-primary)', fontSize: 15 }}>
                      {c.main}
                    </text>
                    <text x={x + 70} y={y + 46} textAnchor="middle" className={c.tone === 'warn' ? styles.labelAmber : c.tone === 'good' ? styles.labelTeal : styles.label}>
                      {c.sub}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </MotionFigure>
  );
}
