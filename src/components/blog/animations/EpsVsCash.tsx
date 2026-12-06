'use client';

import data from '../../../data/valuation-horizons.json';
import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp, pathD, type Pt } from '../motion/math';
import styles from '../motion/Motion.module.css';
import chart from '../charts/Chart.module.css';

const YEARS = data.years;
const X0 = 60;
const X1 = 560;
const Y0 = 280;
const H = 240;
const MAX = 8.5;
const X = (i: number) => X0 + ((X1 - X0) * i) / (YEARS.length - 1);
const Y = (v: number) => Y0 - (v / MAX) * H;

type Num = Record<string, number | null>;
const index = (s: Num): number[] => YEARS.map(y => (s[String(y)] as number) / (s[String(YEARS[0])] as number));

const g = data.googl;
const SERIES = [
  { key: 'eps', label: 'EPS', vals: index(g.eps as Num), color: 'var(--c-blue)', dash: undefined },
  { key: 'ni', label: 'net income', vals: index(g.netIncome as Num), color: 'var(--text-primary)', dash: undefined },
  { key: 'fcf', label: 'free cash flow', vals: index(g.fcf as Num), color: 'var(--c-teal)', dash: undefined },
  { key: 'shares', label: 'share count', vals: index(g.impliedShares as Num), color: 'var(--text-tertiary)', dash: '5 5' },
];

/** Alphabet, indexed to FY2016 = 1: earnings per share vs. the earnings and cash behind it. */
export default function EpsVsCash() {
  const clock = useClock({ duration: 9000 });
  const upto = clamp(clock.t / 0.75) * (YEARS.length - 1);
  const i0 = Math.floor(upto);
  const f = upto - i0;
  const pts = (vals: number[]): Pt[] => {
    const out: Pt[] = vals.slice(0, i0 + 1).map((v, i) => [X(i), Y(v)]);
    if (i0 < vals.length - 1) out.push([X(i0 + f), Y(vals[i0] + (vals[i0 + 1] - vals[i0]) * f)]);
    return out;
  };
  const done = upto >= YEARS.length - 1.001;

  return (
    <MotionFigure
      clock={clock}
      heading="EPS ran ahead of the business that earns it"
      caption="Alphabet, each line indexed to FY2016 = 1. Free cash flow = operating cash flow − capital expenditures. Share count is implied (net income ÷ diluted EPS). Source: Alphabet 10-K filings via SEC EDGAR."
    >
      <svg viewBox="0 0 720 320" className={`${styles.svg} ${chart.root}`} role="img" aria-labelledby="evc-t evc-d">
        <title id="evc-t">Alphabet EPS, net income, free cash flow and share count, FY2016 to FY2025</title>
        <desc id="evc-d">
          Indexed to 2016, diluted EPS grew about 7.8 times, net income about 6.8 times, free cash flow about 2.8 times,
          and the share count fell about 13 percent. In 2025 net income rose 32 percent while free cash flow rose less
          than 1 percent, as capital spending reached 91 billion dollars.
        </desc>

        {[0, 2, 4, 6, 8].map(v => (
          <g key={v}>
            <line x1={X0} y1={Y(v)} x2={X1} y2={Y(v)} className={styles.axis} opacity={0.5} />
            <text x={X0 - 8} y={Y(v) + 4} textAnchor="end" className={styles.label}>{v}×</text>
          </g>
        ))}
        {YEARS.map((y, i) => (i % 3 === 0 || i === YEARS.length - 1) && (
          <text key={y} x={X(i)} y={Y0 + 22} textAnchor="middle" className={styles.label}>{y}</text>
        ))}

        {SERIES.map(s => (
          <path key={s.key} d={pathD(pts(s.vals))} fill="none" stroke={s.color} strokeWidth={s.key === 'shares' ? 1.8 : 2.6}
            strokeDasharray={s.dash} strokeLinejoin="round" />
        ))}
        {SERIES.map(s => {
          const last = done ? s.vals[s.vals.length - 1] : null;
          return last != null && (
            <g key={`l${s.key}`}>
              <circle cx={X(YEARS.length - 1)} cy={Y(last)} r={4} fill={s.color} />
              <text x={X1 + 10} y={Y(last) + 4 + (s.key === 'ni' ? 6 : s.key === 'eps' ? -6 : 0)} className={styles.sub} style={{ fill: s.color }}>
                {s.label} {last.toFixed(1)}×
              </text>
            </g>
          );
        })}

        {done && (
          <g>
            <text x={X0 + 10} y={Y(7.6)} className={styles.labelTeal}>2025: profit +{g.niGrowth1y}%, free cash flow +{g.fcfGrowth1y}%</text>
            <text x={X0 + 10} y={Y(7.6) + 16} className={styles.label}>capex ${Math.round((g.capex as Num)['2025']! / 1000)}B, up from ${Math.round((g.capex as Num)['2024']! / 1000)}B</text>
            <text x={X0 + 10} y={Y(7.6) + 36} className={styles.label}>EPS above net income: {Math.abs(g.shareChange10y)}% fewer shares</text>
          </g>
        )}
      </svg>
    </MotionFigure>
  );
}
