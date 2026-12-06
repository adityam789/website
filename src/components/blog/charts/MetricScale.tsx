import data from '../../../data/valuation-horizons.json';
import styles from '../motion/Motion.module.css';
import chart from './Chart.module.css';

/**
 * Rule-of-thumb scales for each metric, with the three companies placed on them.
 * Bands are conventions, not laws; the post cites where each one comes from.
 */

type Tone = 'bad' | 'warn' | 'mid' | 'good' | 'great' | 's1' | 's2' | 's3' | 's4' | 's5';
type Band = { to: number; label: string; tone: Tone };
type Mark = { name: string; value: number | null; text: string; hollow?: boolean };
type Scale = {
  title: string;
  min: number;
  max: number;
  log?: boolean;
  bands: Band[]; // each band runs from the previous band's `to` (or min) to its own `to`
  ticks: number[];
  fmt: (v: number) => string;
  marks: Mark[];
  note: string;
};

const TONE: Record<Tone, string> = {
  bad: '#d1495b',
  warn: 'var(--c-amber)',
  mid: '#9aa3b2',
  good: '#4fbf9f',
  great: 'var(--c-teal)',
  // sequential, for P/E, where cheap is not automatically good
  s1: '#c9daf2',
  s2: '#9dbde8',
  s3: '#6e9edb',
  s4: '#3f7fcd',
  s5: '#24589e',
};

const g = data.googl;
const t = data.tsla;
const n = data.nvda;
const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v)}%`;

const SCALES: Record<string, Scale> = {
  quality: {
    title: 'Earnings quality: free cash flow ÷ net income',
    min: 0, max: 2,
    bands: [
      { to: 0.5, label: 'weak', tone: 'bad' },
      { to: 0.8, label: 'watch', tone: 'warn' },
      { to: 1.0, label: 'healthy', tone: 'good' },
      { to: 2, label: 'strong', tone: 'great' },
    ],
    ticks: [0, 0.5, 0.8, 1, 1.5, 2],
    fmt: v => v.toFixed(1).replace(/\.0$/, ''),
    marks: [
      { name: 'Alphabet', value: g.fcfToNi, text: `${g.fcfToNi}` },
      { name: 'Tesla', value: t.fcfToNi, text: `${t.fcfToNi}` },
      { name: 'NVIDIA', value: n.fcfToNi, text: `${n.fcfToNi}` },
    ],
    note: 'Latest fiscal year. How much of each dollar of reported profit showed up as spare cash.',
  },
  pe: {
    title: 'Trailing P/E',
    min: 5, max: 500, log: true,
    bands: [
      { to: 10, label: 'low', tone: 's1' },
      { to: 16, label: 'below avg', tone: 's2' },
      { to: 25, label: 'market', tone: 's3' },
      { to: 40, label: 'premium', tone: 's4' },
      { to: 500, label: 'priced for big growth', tone: 's5' },
    ],
    ticks: [5, 10, 16, 25, 40, 100, 500],
    fmt: v => `${v}`,
    marks: [
      { name: 'Alphabet', value: g.pe2025, text: `${g.pe2025}` },
      { name: 'Tesla', value: t.pe2025, text: `${t.pe2025}` },
      { name: 'NVIDIA', value: n.pe2025, text: `${n.pe2025}` },
    ],
    note: 'Log scale. “Low” can mean a bargain or a business in trouble. The S&P 500’s long-run average is about 16; its last-decade average is about 24.',
  },
  growth: {
    title: 'EPS growth, per year (filled: 3 years · hollow: 10 years)',
    min: -40, max: 60,
    bands: [
      { to: 0, label: 'shrinking', tone: 'bad' },
      { to: 7, label: 'slow', tone: 'warn' },
      { to: 15, label: 'solid', tone: 'mid' },
      { to: 25, label: 'strong', tone: 'good' },
      { to: 60, label: 'exceptional, rarely lasts', tone: 'great' },
    ],
    ticks: [-40, -20, 0, 7, 15, 25, 40, 60],
    fmt: v => `${v}%`,
    marks: [
      { name: 'Alphabet', value: g.epsGrowth['3y'], text: `${pct(g.epsGrowth['3y'])} · 10y ${pct(g.epsGrowth['10y'])}` },
      { name: 'Alphabet', value: g.epsGrowth['10y'], text: '', hollow: true },
      { name: 'Tesla', value: t.epsGrowth['3y'], text: `${pct(t.epsGrowth['3y'])} · 10y n/a` },
      { name: 'NVIDIA', value: n.epsGrowth['3y'], text: `${pct(n.epsGrowth['3y'])} · 10y ${pct(n.epsGrowth['10y'])}` },
      { name: 'NVIDIA', value: n.epsGrowth['10y'], text: '', hollow: true },
    ],
    note: 'Many valuation models assume about 7% a year for the S&P 500 as a whole.',
  },
  peg: {
    title: 'PEG (P/E ÷ growth), using 10-year growth',
    min: 0, max: 3,
    bands: [
      { to: 1, label: 'cheap for its growth', tone: 'great' },
      { to: 2, label: 'fair to full', tone: 'mid' },
      { to: 3, label: 'expensive for its growth', tone: 'bad' },
    ],
    ticks: [0, 0.5, 1, 1.5, 2, 2.5, 3],
    fmt: v => `${v}`,
    marks: [
      { name: 'Alphabet', value: g.peg2025['10y'], text: `${g.peg2025['10y']}` },
      { name: 'Tesla', value: null, text: 'n/a: no positive growth' },
      { name: 'NVIDIA', value: n.peg2025['10y'], text: `${n.peg2025['10y']}` },
    ],
    note: 'Peter Lynch’s rule of thumb: about 1 is fair. Only defined when growth is positive.',
  },
  dcf: {
    title: 'Price vs. DCF value (my default assumptions)',
    min: -60, max: 100,
    bands: [
      { to: -33, label: 'margin of safety', tone: 'great' },
      { to: 0, label: 'cushion', tone: 'good' },
      { to: 25, label: 'fully priced', tone: 'mid' },
      { to: 100, label: 'price needs more than the model', tone: 'warn' },
    ],
    ticks: [-60, -33, 0, 25, 50, 100],
    fmt: v => `${v > 0 ? '+' : ''}${v}%`,
    marks: [
      { name: 'Alphabet', value: g.priceVsDcfPct, text: `${pct(g.priceVsDcfPct)} ($${g.dcfDefault} model)` },
      { name: 'Tesla', value: null, text: 'not modelled' },
      { name: 'NVIDIA', value: n.priceVsDcfPct, text: `${pct(n.priceVsDcfPct)} ($${n.dcfDefault} model)` },
    ],
    note: 'Negative = price below the model’s value. Graham wanted at least a third off. Based on the slider defaults above.',
  },
};

const X0 = 110;
const X1 = 690;

export default function MetricScale({ metric }: { metric: keyof typeof SCALES }) {
  const s = SCALES[metric];
  const f = (v: number) => (s.log ? Math.log10(v) : v);
  const X = (v: number) => {
    const c = Math.min(Math.max(v, s.min), s.max);
    return X0 + ((f(c) - f(s.min)) / (f(s.max) - f(s.min))) * (X1 - X0);
  };
  const rows = Array.from(new Set(s.marks.map(m => m.name)));
  const H = 92 + rows.length * 30;
  const starts = s.bands.map((_, i) => (i === 0 ? s.min : s.bands[i - 1].to));

  return (
    <figure className={styles.figure}>
      <p className={styles.heading}>{s.title}</p>
      <svg viewBox={`0 0 720 ${H}`} className={`${styles.svg} ${chart.root}`} role="img"
        aria-label={`${s.title}. Bands: ${s.bands.map((b, i) => `${b.label} ${i === 0 ? 'below' : 'up to'} ${s.fmt(b.to)}`).join('; ')}. ${s.marks.filter(m => m.text).map(m => `${m.name}: ${m.text}`).join('; ')}.`}>
        {s.bands.map((b, i) => {
          const x0 = X(starts[i]);
          const x1 = X(b.to);
          const w = x1 - x0;
          return (
            <g key={b.label}>
              <rect x={x0 + 1} y={22} width={w - 2} height={18} rx={4} fill={TONE[b.tone]} opacity={0.85} />
              <text x={x0 + w / 2} y={14} textAnchor="middle" className={styles.label} style={{ fontSize: w < 70 ? 10 : 11 }}>{b.label}</text>
            </g>
          );
        })}
        {s.ticks.map(v => (
          <text key={v} x={X(v)} y={56} textAnchor="middle" className={styles.label}>{s.fmt(v)}</text>
        ))}
        {rows.map((name, i) => {
          const y = 86 + i * 30;
          const ms = s.marks.filter(m => m.name === name);
          const label = ms.find(m => m.text)?.text ?? '';
          const solid = ms.find(m => !m.hollow);
          return (
            <g key={name}>
              <text x={X0 - 14} y={y + 4} textAnchor="end" className={styles.sub} style={{ fill: 'var(--text-primary)' }}>{name}</text>
              <line x1={X0} y1={y} x2={X1} y2={y} className={styles.axis} opacity={0.5} />
              {ms.map((m, k) => m.value != null && (
                <circle key={k} cx={X(m.value)} cy={y} r={6} fill={m.hollow ? 'var(--bg-primary, transparent)' : 'var(--text-primary)'}
                  stroke="var(--text-primary)" strokeWidth={2} />
              ))}
              {solid?.value != null && solid.value > s.max && (
                <text x={X1 + 6} y={y + 4} className={styles.label}>›</text>
              )}
              <text
                x={solid?.value != null ? (X(solid.value) > X1 - 170 ? X(solid.value) - 12 : X(solid.value) + 12) : X0}
                y={y - 9}
                textAnchor={solid?.value != null && X(solid.value) > X1 - 170 ? 'end' : 'start'}
                className={styles.label}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className={styles.caption}>{s.note}</figcaption>
    </figure>
  );
}
