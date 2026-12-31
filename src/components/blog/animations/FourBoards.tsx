'use client';

import data from '../../../data/benchmark-landscape.json';
import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { smooth } from '../motion/math';
import styles from '../motion/Motion.module.css';

type Row = (typeof data.fourBoards)[number];
type Key = 'aa' | 'vals' | 'livebench' | 'kernelbench';

const BOARDS: { key: Key; title: string; sub: string; fmt: (v: number) => string }[] = [
  { key: 'aa', title: 'Artificial Analysis', sub: 'index v5.1.1', fmt: v => v.toFixed(1) },
  { key: 'vals', title: 'Vals Index', sub: 'v2.3', fmt: v => `${v.toFixed(2)}%` },
  { key: 'livebench', title: 'LiveBench 2.0', sub: 'overall', fmt: v => v.toFixed(1) },
  { key: 'kernelbench', title: 'kernelbench.com', sub: 'speedup, one task', fmt: v => `${v.toFixed(0)}×` },
];
const X = [185, 340, 495, 650];
const Y = (rank: number) => 84 + rank * 46;
const rankOf = (r: Row, k: Key) => data.fourBoards.filter(o => o[k] > r[k]).length;
const TONE: Record<string, 'amber' | 'teal'> = { 'GPT-6.3 Astra': 'amber', 'Fable 5.2': 'teal' };

/** The same five models ranked by four leaderboards; two are highlighted because they move the most. */
export default function FourBoards() {
  const clock = useClock({ duration: 7000, loop: false });
  const reach = (i: number) => (i === 0 ? 1 : smooth(0.06 + (i - 1) * 0.28, 0.28 + (i - 1) * 0.28, clock.t));

  return (
    <MotionFigure
      clock={clock}
      heading="Same five models, four boards, no shared order"
      caption="Rank among these five models only, not each board’s full ranking. Scores read on 29 December 2026. Effort settings differ between boards, so each column is a model plus a configuration. kernelbench.com column: Kimi-Linear Decode on an RTX PRO 6000."
    >
      <svg viewBox="0 0 720 304" className={styles.svg} role="img" aria-labelledby="fb-t fb-d">
        <title id="fb-t">Ranks of five models on four leaderboards</title>
        <desc id="fb-d">
          {BOARDS.map(b =>
            `${b.title}: ${[...data.fourBoards].sort((p, q) => q[b.key] - p[b.key]).map(r => `${r.name} ${b.fmt(r[b.key])}`).join(', ')}.`,
          ).join(' ')}
        </desc>
        {BOARDS.map((b, i) => (
          <g key={b.key} opacity={0.35 + 0.65 * reach(i)}>
            <text x={X[i]} y={24} textAnchor="middle" className={styles.sub} style={{ fill: 'var(--text-primary)', fontSize: 14 }}>{b.title}</text>
            <text x={X[i]} y={42} textAnchor="middle" className={styles.label}>{b.sub}</text>
          </g>
        ))}
        {[...data.fourBoards].sort((a, b) => Number(a.name in TONE) - Number(b.name in TONE)).map(r => {
          const tone = TONE[r.name];
          const line = tone === 'amber' ? styles.trailAmber : tone === 'teal' ? styles.trailTeal : styles.trailMuted;
          return (
            <g key={r.name}>
              {[1, 2, 3].map(i => {
                const p = reach(i);
                if (p <= 0) return null;
                const y0 = Y(rankOf(r, BOARDS[i - 1].key));
                const y1 = Y(rankOf(r, BOARDS[i].key));
                const m = (X[i - 1] + X[i]) / 2;
                return (
                  <path key={i} d={`M${X[i - 1]} ${y0}C${m} ${y0} ${m} ${y1} ${X[i]} ${y1}`} pathLength={1}
                    strokeDasharray={`${p} 1`} className={line} style={tone ? { strokeWidth: 3 } : { opacity: 0.6 }} />
                );
              })}
              <text x={X[0] - 40} y={Y(rankOf(r, 'aa')) + 5} textAnchor="end" className={styles.sub}
                style={{ fill: 'var(--text-primary)', fontWeight: tone ? 600 : 400 }}>{r.name}</text>
              {BOARDS.map((b, i) => (
                <g key={b.key} opacity={i === 0 ? 1 : smooth(0.75, 1, reach(i))}>
                  <rect x={X[i] - 29} y={Y(rankOf(r, b.key)) - 13} width={58} height={26} rx={13} style={{ fill: 'var(--surface)' }} />
                  <rect x={X[i] - 29} y={Y(rankOf(r, b.key)) - 13} width={58} height={26} rx={13}
                    className={tone === 'amber' ? styles.chipAmber : tone === 'teal' ? styles.chipTeal : styles.chip} />
                  <text x={X[i]} y={Y(rankOf(r, b.key)) + 4.5} textAnchor="middle" className={styles.sub}
                    style={{ fill: 'var(--text-primary)' }}>{b.fmt(r[b.key])}</text>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </MotionFigure>
  );
}
