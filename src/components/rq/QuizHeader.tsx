import type { RqAnswer } from '../../lib/rq/scoring';
import styles from '../../app/rq/rq.module.css';

/** One heart fills on every answered scene (match, twist or original): there's no way to lose chemistry. */
export function ChemistryMeter({ answered, total }: { answered: number; total: number }) {
  return (
    <span className={styles.meter} role="img" aria-label={`Chemistry: ${answered} of ${total} scenes`}>
      <span className={styles.hearts} aria-hidden="true">
        {Array.from({ length: total }, (_, k) => (
          k < answered
            ? <span key={k} className={`${styles.heart} ${styles.heartOn}`}>♥</span>
            : <span key={k} className={styles.heart}>♡</span>
        ))}
      </span>
      <span className={styles.mono} aria-hidden="true">{answered}/{total}</span>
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
        <ChemistryMeter answered={answers.length} total={total} />
      </div>
      <ProgressBar answered={answers.length} current={current} total={total} />
    </>
  );
}
