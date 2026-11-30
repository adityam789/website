import { tally, type RqAnswer } from '../../lib/rq/scoring';
import styles from '../../app/rq/rq.module.css';

const HEART_CLASS: Record<RqAnswer['kind'], string> = {
  match: styles.heartMatch,
  twist: styles.heartTwist,
  original: styles.heartOriginal,
};

/**
 * One heart fills on every answered scene, so there's no way to lose chemistry. Its color says how:
 * cherry = same brain cell, blush = plot twist (same as its badge), butter = original. The label spells the mix out,
 * so color is never the only signal.
 */
export function ChemistryMeter({ answers, total }: { answers: RqAnswer[]; total: number }) {
  const c = tally(answers);
  const mix = [
    c.match && `${c.match} same brain cell`,
    c.twist && `${c.twist} plot ${c.twist === 1 ? 'twist' : 'twists'}`,
    c.original && `${c.original} ${c.original === 1 ? 'original' : 'originals'}`,
  ].filter(Boolean).join(', ');
  return (
    <span
      className={styles.meter}
      role="img"
      aria-label={`Chemistry: ${answers.length} of ${total} scenes${mix ? ` (${mix})` : ''}`}
      title={mix ? `♥ ${mix}` : undefined}
    >
      <span className={styles.hearts} aria-hidden="true">
        {Array.from({ length: total }, (_, k) => {
          const a = answers[k];
          return a
            ? <span key={k} className={`${styles.heart} ${styles.heartOn} ${HEART_CLASS[a.kind]}`}>♥</span>
            : <span key={k} className={styles.heart}>♡</span>;
        })}
      </span>
      <span className={styles.mono} aria-hidden="true">{answers.length}/{total}</span>
    </span>
  );
}

/** 12 segments in 3 acts of 4; answered = filled, current = cherry outline. */
export function ProgressBar({ answered, current, total }: { answered: number; current: number; total: number }) {
  return (
    <div className={styles.progress} aria-hidden="true">
      {Array.from({ length: total }, (_, k) => {
        const cls = k < answered ? styles.segDone : k === current ? styles.segNow : '';
        const gap = k === 3 || k === 7 ? styles.segGap : '';
        return <div key={k} className={`${styles.seg} ${cls} ${gap}`} />;
      })}
    </div>
  );
}

export default function QuizHeader({ answers, current, total }: { answers: RqAnswer[]; current: number; total: number }) {
  return (
    <>
      <div className={styles.header}>
        <span className={styles.mono}>meet-cute.exe</span>
        <ChemistryMeter answers={answers} total={total} />
      </div>
      <ProgressBar answered={answers.length} current={current} total={total} />
    </>
  );
}
