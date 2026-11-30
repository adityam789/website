import styles from '../../app/rq/rq.module.css';

export type RqRecord = { qid: string; choice: number; match: boolean };

/** One slot per scene: ♥ for a match, ↺ for a plot twist (still counted), ♡ for not yet played. */
export function ChemistryMeter({ answers, total }: { answers: RqRecord[]; total: number }) {
  const matches = answers.filter(a => a.match).length;
  return (
    <span className={styles.meter} role="img" aria-label={`Chemistry: ${matches} of ${total}`}>
      <span className={styles.hearts} aria-hidden="true">
        {Array.from({ length: total }, (_, k) => {
          const a = answers[k];
          if (!a) return <span key={k} className={styles.heart}>♡</span>;
          if (a.match) return <span key={k} className={`${styles.heart} ${styles.heartOn}`}>♥</span>;
          return <span key={k} className={`${styles.heart} ${styles.twistTick}`}>↺</span>;
        })}
      </span>
      <span className={styles.mono} aria-hidden="true">{matches}/{total}</span>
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

export default function QuizHeader({ answers, current, total }: { answers: RqRecord[]; current: number; total: number }) {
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
