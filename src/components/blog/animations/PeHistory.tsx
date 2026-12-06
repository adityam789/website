'use client';

import data from '../../../data/valuation-horizons.json';
import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, pathD, type Pt } from '../motion/math';
import styles from '../motion/Motion.module.css';
import chart from '../charts/Chart.module.css';

/** A surface-coloured outline under a label, so lines that cross it stay behind the text. */
const HALO = { paintOrder: 'stroke', stroke: 'var(--surface)', strokeWidth: 5, strokeLinejoin: 'round' } as const;

const YEARS = data.years;
const X0 = 70;
const X1 = 640;
const Y0 = 270; // P/E of 10
const H = 220;
const LO = 1; // log10(10)
const HI = Math.log10(1200);
const X = (i: number) => X0 + ((X1 - X0) * i) / (YEARS.length - 1);
const Y = (pe: number) => Y0 - ((Math.log10(pe) - LO) / (HI - LO)) * H;
const GRID = [10, 30, 100, 300, 1000];

type Series = Record<string, number | null>;
const peOf = (s: Series, y: number) => s[String(y)];

function line(s: Series, upto: number): Pt[][] {
  // split into runs so loss years leave a gap instead of a fake line
  const runs: Pt[][] = [];
  let cur: Pt[] = [];
  YEARS.forEach((y, i) => {
    const v = peOf(s, y);
    if (i > upto || v == null) {
      if (cur.length) runs.push(cur);
      cur = [];
      return;
    }
    cur.push([X(i), Y(v)]);
  });
  if (cur.length) runs.push(cur);
  return runs;
}

/** Trailing P/E at each fiscal year end, Alphabet vs. Tesla vs. NVIDIA, on a log scale. */
export default function PeHistory() {
  const clock = useClock({ duration: 9000 });
  const upto = clamp(clock.t / 0.8) * (YEARS.length - 1);
  const idx = Math.floor(upto + 1e-6);
  const g = data.googl.pe as Series;
  const t = data.tsla.pe as Series;
  const nv = data.nvda.pe as Series;
  const year = YEARS[idx];

  return (
    <MotionFigure
      clock={clock}
      heading="One year’s P/E is a mood. Ten years of it is a personality."
      caption="Trailing P/E = price at fiscal year end ÷ that year’s diluted EPS (split-adjusted). Log scale. NVIDIA’s fiscal year ends in late January, so its FY2017–FY2026 sit under 2016–2025. Tesla has no P/E in loss years. Sources: 10-K filings via SEC EDGAR; prices from StatMuse (GOOGL), Macrotrends (TSLA) and Digrin (NVDA)."
    >
      <svg viewBox="0 0 720 320" className={`${styles.svg} ${chart.root}`} role="img" aria-labelledby="peh-t peh-d">
        <title id="peh-t">Trailing P/E at each fiscal year end, Alphabet, Tesla and NVIDIA, 2016 to 2025</title>
        <desc id="peh-d">
          Alphabet’s P/E stays between about 19 and 30 every year except 2017, when a one-off tax charge pushed it to 58.
          Tesla has no P/E from 2016 to 2019 because it lost money, then swings from about 1,120 in 2020 to 216 in 2021,
          34 in 2022, 58 in 2023, 198 in 2024 and 416 in 2025. NVIDIA ranges from about 22 to 75, peaks at 112 when
          earnings halved in fiscal 2023, then falls to 52, 41 and 39 as earnings grow about 28-fold.
        </desc>

        {GRID.map(v => (
          <g key={v}>
            <line x1={X0} y1={Y(v)} x2={X1} y2={Y(v)} className={styles.axis} opacity={0.6} />
            <text x={X0 - 10} y={Y(v) + 4} textAnchor="end" className={styles.label}>{v.toLocaleString()}</text>
          </g>
        ))}
        {YEARS.map((y, i) => (
          <text key={y} x={X(i)} y={Y0 + 40} textAnchor="middle" className={styles.label} opacity={i <= idx ? 1 : 0.4}>
            {y}
          </text>
        ))}
        <text x={X0 - 10} y={30} textAnchor="end" className={styles.label}>P/E</text>

        {/* Tesla loss years */}
        {YEARS.map((y, i) => peOf(t, y) == null && i <= idx && (
          <g key={`loss${y}`}>
            <rect x={X(i) - 22} y={Y0 + 8} width={44} height={16} rx={4} className={styles.chipAmber} />
            <text x={X(i)} y={Y0 + 20} textAnchor="middle" className={styles.labelAmber}>loss</text>
          </g>
        ))}

        {line(g, idx).map((run, k) => <path key={`g${k}`} d={pathD(run)} fill="none" stroke="var(--c-blue)" strokeWidth={2.5} strokeLinejoin="round" />)}
        {line(t, idx).map((run, k) => <path key={`t${k}`} d={pathD(run)} fill="none" stroke="var(--c-amber)" strokeWidth={2.5} strokeLinejoin="round" />)}
        {line(nv, idx).map((run, k) => <path key={`n${k}`} d={pathD(run)} fill="none" stroke="var(--c-teal)" strokeWidth={2.5} strokeLinejoin="round" />)}
        {YEARS.map((y, i) => i <= idx && (
          <g key={`d${y}`}>
            {peOf(g, y) != null && <circle cx={X(i)} cy={Y(peOf(g, y)!)} r={4} fill="var(--c-blue)" />}
            {peOf(t, y) != null && <circle cx={X(i)} cy={Y(peOf(t, y)!)} r={4} fill="var(--c-amber)" />}
            {peOf(nv, y) != null && <circle cx={X(i)} cy={Y(peOf(nv, y)!)} r={4} fill="var(--c-teal)" />}
          </g>
        ))}

        {idx >= 1 && (
          <text x={X(1) + 8} y={Y(58) - 8} className={styles.label} style={HALO}>58: one-off 2017 tax charge</text>
        )}
        {idx >= 4 && <text x={X(4) + 8} y={Y(1120) + 4} className={styles.labelAmber}>1,120: first profit</text>}
        {idx >= 6 && <text x={X(6) + 6} y={Y(34) + 18} className={styles.labelAmber}>34</text>}
        {idx >= 9 && <text x={X(9) - 6} y={Y(416) - 10} textAnchor="end" className={styles.labelAmber}>416</text>}
        {idx >= 6 && <text x={X(6) + 10} y={Y(112) - 8} className={styles.labelTeal} style={HALO}>112: earnings slump</text>}
        {idx >= 9 && <text x={X(9) + 4} y={Y(39) - 10} textAnchor="end" className={styles.labelTeal}>39</text>}

        <g>
          <circle cx={X0 + 4} cy={20} r={5} fill="var(--c-blue)" />
          <text x={X0 + 14} y={24} className={styles.sub}>Alphabet {peOf(g, year) != null ? peOf(g, year)!.toFixed(1) : '—'}</text>
          <circle cx={X0 + 154} cy={20} r={5} fill="var(--c-amber)" />
          <text x={X0 + 164} y={24} className={styles.sub}>Tesla {peOf(t, year) != null ? peOf(t, year)!.toFixed(1) : 'n/a (loss)'}</text>
          <circle cx={X0 + 324} cy={20} r={5} fill="var(--c-teal)" />
          <text x={X0 + 334} y={24} className={styles.sub}>NVIDIA {peOf(nv, year) != null ? peOf(nv, year)!.toFixed(1) : '—'}</text>
          <text x={X1} y={24} textAnchor="end" className={styles.label}>FY{year}</text>
        </g>
      </svg>
    </MotionFigure>
  );
}
