import { useEffect, useRef } from 'react';
import type { RqQuestion } from '../../data/rq';
import RevealCard from './RevealCard';
import styles from '../../app/rq/rq.module.css';

type Props = {
  q: RqQuestion;
  /** The visitor's choice, or null while unanswered. */
  choice: number | null;
  line: string;
  last: boolean;
  onAnswer: (k: number) => void;
  onNext: () => void;
};

/**
 * Prompt + options as plain aria-pressed buttons in a labelled group (not ARIA radios: picking is an
 * immediate action). Keys 1–n choose while unanswered; once answered, Next takes focus and Enter
 * activates it natively, so there is no global Enter handler to double-advance.
 */
export default function QuestionCard({ q, choice, line, last, onAnswer, onNext }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const answered = choice !== null;
  const headingId = `rq-${q.id}`;

  // Ignore clicks in the first moments after a scene mounts, so the second half of a double-tap on
  // "Next" (or "Roll camera") can't land on an option of the new scene.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
    heading.current?.focus({ preventScroll: true });
  }, [q.id]);
  // event.timeStamp shares performance.now()'s clock.
  const choose = (k: number, e: React.MouseEvent) => {
    if (!answered && e.timeStamp - shownAt.current > 350) onAnswer(k);
  };

  useEffect(() => {
    if (answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= q.options.length) {
        e.preventDefault();
        onAnswer(n - 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [answered, q.options.length, onAnswer]);

  const guess = q.type === 'guess';
  return (
    <>
      <p className={`${styles.mono} ${styles.cherry}`}>
        act {q.act} · scene {String(q.scene).padStart(2, '0')}{guess ? ' · guess round' : ''}{' '}
        <span className={`${styles.soft} ${styles.keyhint}`} aria-hidden="true">· press 1–{q.options.length}</span>
      </p>
      <h2 ref={heading} id={headingId} className={styles.prompt} tabIndex={-1}>{q.prompt}</h2>
      <div className={styles.options} role="group" aria-labelledby={headingId}>
        {q.options.map((o, k) => {
          const theirs = answered && q.aditya.includes(k);
          return (
            <button
              key={k}
              type="button"
              className={`${styles.opt} ${theirs ? styles.optAditya : ''}`}
              aria-pressed={choice === k}
              aria-disabled={answered || undefined}
              onClick={e => choose(k, e)}
            >
              <span className={styles.optNum} aria-hidden="true">{k + 1}</span>
              {o}
              {theirs && (
                <>
                  <span className={styles.tag} aria-hidden="true">{guess ? 'the lie' : 'aditya'}</span>
                  <span className={styles.sr}>{guess ? ' (the lie)' : " (Aditya's pick)"}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className={styles.reveal} aria-live="polite">
        {answered && <RevealCard q={q} choice={choice} line={line} last={last} onNext={onNext} />}
      </div>
    </>
  );
}
