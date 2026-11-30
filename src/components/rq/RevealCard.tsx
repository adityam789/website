import { useEffect, useRef } from 'react';
import type { RqQuestion } from '../../data/rq';
import { joinPicks, type RqAnswer } from '../../lib/rq/scoring';
import styles from '../../app/rq/rq.module.css';

/** Aditya's pick, quip and the match/twist/original badge (icon + words, never color alone). Next takes focus. */
export default function RevealCard({ q, answer, line, last, onNext }: {
  q: RqQuestion; answer: RqAnswer; line: string; last: boolean; onNext: () => void;
}) {
  const next = useRef<HTMLButtonElement>(null);
  const match = answer.kind === 'match';

  useEffect(() => {
    const b = next.current;
    if (!b) return;
    b.focus({ preventScroll: true });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    b.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, []);

  const badge = match
    ? <span className={`${styles.badge} ${styles.badgeMatch}`}>{q.type === 'guess' ? '✓ caught the lie' : "✓ it's a match"}</span>
    : answer.kind === 'original'
      ? <span className={`${styles.badge} ${styles.badgeOriginal}`}>✎ original</span>
      : <span className={`${styles.badge} ${styles.badgeTwist}`}>↺ plot twist</span>;

  return (
    <div className={styles.card}>
      {badge}
      {q.type === 'guess' ? (
        <>
          <p className={`${styles.quip} ${styles.quipGuess}`}>{match ? q.quip : q.twistLine}</p>
          {q.truths && (
            <ul className={styles.truths}>
              {q.truths.map(t => (
                <li key={t.text}>
                  {t.text}
                  {t.link && <a href={t.link.href} target="_blank" rel="noopener noreferrer">{t.link.label}</a>}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <p className={`${styles.mono} ${styles.soft} ${styles.pickedLabel}`}>aditya picked</p>
          <p className={styles.pick}>{joinPicks(q)}</p>
          <p className={styles.quip}>“{q.quip}”</p>
          <p className={styles.line}>{line}</p>
        </>
      )}
      <button ref={next} type="button" className={`${styles.btn} ${styles.primary} ${styles.block} ${styles.nextBtn}`} onClick={onNext}>
        {last ? 'See the ending →' : 'Next scene →'}
      </button>
    </div>
  );
}
