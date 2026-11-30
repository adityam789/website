import { useEffect, useRef, useState } from 'react';
import { RQ_WRITE_IN_MAX, type RqQuestion } from '../../data/rq';
import { canWriteIn, type RqAnswer } from '../../lib/rq/scoring';
import RevealCard from './RevealCard';
import styles from '../../app/rq/rq.module.css';

type Props = {
  q: RqQuestion;
  /** The visitor's scored answer, or null while unanswered. */
  answer: RqAnswer | null;
  line: string;
  last: boolean;
  onAnswer: (input: { choice: number } | { text: string }) => void;
  onNext: () => void;
};

/**
 * Prompt + options as plain aria-pressed buttons in a labelled group (not ARIA radios: picking is an
 * immediate action), plus a "✎ My own answer" write-in on every question but the guess round.
 * Keys 1–n choose and the last key opens the write-in while unanswered; once answered, Next takes
 * focus and Enter activates it natively, so there is no global Enter handler to double-advance.
 */
export default function QuestionCard({ q, answer, line, last, onAnswer, onNext }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');
  const answered = answer !== null;
  const headingId = `rq-${q.id}`;
  const formId = `rq-wi-${q.id}`;
  const writable = canWriteIn(q);
  const nKeys = q.options.length + (writable ? 1 : 0);
  const original = answer?.kind === 'original';

  // Ignore clicks in the first moments after a scene mounts, so the second half of a double-tap on
  // "Next" (or "Roll camera") can't land on an option of the new scene.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
    heading.current?.focus({ preventScroll: true });
  }, [q.id]);
  // event.timeStamp shares performance.now()'s clock.
  const tooSoon = (e: React.MouseEvent) => e.timeStamp - shownAt.current <= 350;

  // Focus the write-in input once its form is shown.
  useEffect(() => {
    if (writing) input.current?.focus();
  }, [writing]);

  const lockIn = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim().slice(0, RQ_WRITE_IN_MAX);
    if (!text) {
      setErr('Type something first, or pick an option.');
      input.current?.focus();
      return;
    }
    setWriting(false);
    onAnswer({ text });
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
        onAnswer({ choice: n - 1 });
      } else if (writable && n === nKeys) {
        e.preventDefault();
        setWriting(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [answered, q.options.length, writable, nKeys, onAnswer]);

  const guess = q.type === 'guess';
  return (
    <>
      <p className={`${styles.mono} ${styles.cherry}`}>
        act {q.act} · scene {String(q.scene).padStart(2, '0')}{guess ? ' · guess round' : ''}{' '}
        <span className={`${styles.soft} ${styles.keyhint}`} aria-hidden="true">· press 1–{nKeys}</span>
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
              aria-pressed={answer?.choice === k}
              aria-disabled={answered || undefined}
              onClick={e => { if (!answered && !tooSoon(e)) onAnswer({ choice: k }); }}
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
        {writable && (
          <button
            type="button"
            className={`${styles.opt} ${styles.optWrite}`}
            aria-pressed={original}
            aria-disabled={answered || undefined}
            aria-expanded={writing && !answered}
            aria-controls={formId}
            onClick={e => { if (!answered && !tooSoon(e)) setWriting(true); }}
          >
            <span className={styles.optNum} aria-hidden="true">{nKeys}</span>
            {original ? `✎ “${answer?.text ?? ''}”` : '✎ My own answer'}
          </button>
        )}
      </div>
      {writable && (
        <form id={formId} className={styles.writein} hidden={!writing || answered} noValidate onSubmit={lockIn}>
          <label htmlFor={`${formId}-text`} className={styles.sr}>Your own answer</label>
          <input
            ref={input}
            id={`${formId}-text`}
            type="text"
            className={styles.input}
            maxLength={RQ_WRITE_IN_MAX}
            placeholder="Write your own line"
            autoComplete="off"
            aria-describedby={`${formId}-err`}
            aria-invalid={!!err || undefined}
            value={draft}
            onChange={e => { setDraft(e.target.value); setErr(''); }}
          />
          <p className={styles.err} id={`${formId}-err`} role="alert">{err}</p>
          <button type="submit" className={`${styles.btn} ${styles.block}`}>Lock it in</button>
        </form>
      )}
      <div className={styles.reveal} aria-live="polite">
        {answer && <RevealCard q={q} answer={answer} line={line} last={last} onNext={onNext} />}
      </div>
    </>
  );
}
