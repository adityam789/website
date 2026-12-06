'use client';

import { useState } from 'react';
import data from '../../../data/valuation-horizons.json';
import styles from '../motion/Motion.module.css';
import chart from '../charts/Chart.module.css';

type Co = { name: string; fcf0: number; shares: number; price: number; when: string };
const num = (o: unknown, k: string) => (o as Record<string, number>)[k];
const COS: Record<'googl' | 'nvda', Co> = {
  googl: {
    name: 'Alphabet',
    fcf0: num(data.googl.fcf, '2025') / 1000,
    shares: num(data.googl.impliedShares, '2025') / 1000,
    price: num(data.googl.price, '2025'),
    when: 'end of 2025',
  },
  nvda: {
    name: 'NVIDIA',
    fcf0: num(data.nvda.fcf, '2025') / 1000,
    shares: num(data.nvda.impliedShares, '2025') / 1000,
    price: num(data.nvda.price, '2025'),
    when: 'end of Jan 2026',
  },
};

/** Years 1-5 grow at g1, years 6-10 fade linearly to gT, then a perpetuity. Returns $B. */
function dcf(fcf0: number, g1: number, r: number, gT: number) {
  const pv: number[] = [];
  let f = fcf0;
  for (let y = 1; y <= 10; y++) {
    const g = y <= 5 ? g1 : g1 + ((gT - g1) * (y - 5)) / 5;
    f *= 1 + g;
    pv.push(f / (1 + r) ** y);
  }
  const pvTv = (f * (1 + gT)) / (r - gT) / (1 + r) ** 10;
  return { pv, pvTv, ev: pv.reduce((s, v) => s + v, 0) + pvTv };
}

function impliedGrowth(c: Co, r: number, gT: number) {
  let lo = -0.2;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (dcf(c.fcf0, m, r, gT).ev / c.shares < c.price) lo = m;
    else hi = m;
  }
  return lo;
}

function Slider(props: { label: string; value: number; min: number; max: number; step: number; fmt: (v: number) => string; onChange: (v: number) => void }) {
  const { label, value, min, max, step, fmt, onChange } = props;
  return (
    <label className={styles.scrub} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4, minWidth: 180 }}>
      <span className={styles.readout}>{label}: {fmt(value)}</span>
      <input type="range" className={styles.range} min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))} aria-label={label} />
    </label>
  );
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const W = 680;

/** A small DCF you can push around, for Alphabet and NVIDIA. */
export default function DcfLab() {
  const [mode, setMode] = useState<'googl' | 'nvda'>('googl');
  const [r, setR] = useState(0.09);
  const [g1, setG1] = useState(0.12);
  const [gT, setGT] = useState(0.03);
  const c = COS[mode];
  const { pv, pvTv, ev } = dcf(c.fcf0, g1, r, gT);
  const perShare = ev / c.shares;
  const tvShare = pvTv / ev;
  const need = impliedGrowth(c, r, gT);
  const k = (W - 40) / ev;
  const xs = pv.reduce<number[]>((acc, v) => [...acc, acc[acc.length - 1] + v * k], [20]);

  return (
    <figure className={styles.figure}>
      <p className={styles.heading}>Push the DCF yourself</p>
      <div className={styles.controls} style={{ marginTop: 0, marginBottom: 8 }}>
        <div className={styles.phases} role="group" aria-label="Choose a company">
          {(['googl', 'nvda'] as const).map(m => (
            <button key={m} type="button" aria-pressed={mode === m}
              className={`${styles.phase} ${mode === m ? styles.phaseOn : ''}`} onClick={() => setMode(m)}>
              {COS[m].name}
            </button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} 230`} className={`${styles.svg} ${chart.root}`} role="img"
        aria-label={`${c.name} DCF: about $${Math.round(perShare)} per share versus $${Math.round(c.price)} at the ${c.when}; ${Math.round(tvShare * 100)} percent of value comes after year 10; matching the price needs about ${Math.round(need * 100)} percent growth a year for five years.`}>
        <text x={20} y={34} className={styles.sub} style={{ fill: 'var(--text-primary)', fontSize: 22 }}>${Math.round(perShare)} a share</text>
        <text x={20} y={56} className={styles.label}>vs. ${c.price.toFixed(2)} at the {c.when} · starting free cash flow ${Math.round(c.fcf0)}B</text>
        {pv.map((v, i) => (
          <rect key={i} x={xs[i]} y={80} width={Math.max(v * k - 2, 1)} height={52} rx={3} fill="var(--c-blue)" opacity={0.55 + i * 0.04} />
        ))}
        <rect x={xs[10]} y={80} width={Math.max(pvTv * k, 1)} height={52} rx={3} fill="var(--c-teal)" />
        <text x={20} y={154} className={styles.label}>years 1–10: {Math.round((1 - tvShare) * 100)}%</text>
        <text x={W - 20} y={154} textAnchor="end" className={styles.labelTeal}>after year 10 (terminal value): {Math.round(tvShare * 100)}%</text>
        <text x={20} y={194} className={styles.sub} style={{ fill: 'var(--text-primary)' }}>
          To match the price: about {Math.round(need * 100)}% free-cash-flow growth a year for five years
        </text>
        <text x={20} y={214} className={styles.label}>at this discount rate and terminal growth</text>
      </svg>
      <div className={styles.controls}>
        <Slider label="growth, yrs 1–5" value={g1} min={0} max={0.4} step={0.01} fmt={pct} onChange={setG1} />
        <Slider label="discount rate" value={r} min={0.07} max={0.13} step={0.005} fmt={pct} onChange={setR} />
        <Slider label="terminal growth" value={gT} min={0.015} max={0.04} step={0.0025} fmt={pct} onChange={setGT} />
      </div>
      <figcaption className={styles.caption}>
        Illustrative model, not a valuation or a recommendation. Starts from the latest fiscal year’s free cash flow (operating cash flow − capital spending);
        years 6–10 fade to terminal growth; per-share value ignores net cash and debt. Each blue block is one year’s cash in today’s dollars.
      </figcaption>
    </figure>
  );
}
