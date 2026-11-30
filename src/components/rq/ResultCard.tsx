import { Fragment, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { RQ_URL } from '../../data/rq';
import { datePlan, statsLine, tally, tropeFor, type RqAnswer } from '../../lib/rq/scoring';
import styles from '../../app/rq/rq.module.css';

const HEART = 'M12 21s-7.5-4.6-10-9.3C.4 8.6 2.2 4.5 6 4.5c2.3 0 3.7 1.3 4.5 2.6l1.5 2 1.5-2c.8-1.3 2.2-2.6 4.5-2.6 3.8 0 5.6 4.1 4 7.2C19.5 16.4 12 21 12 21z';

/** One burst of hearts + dots in palette colors, skipped under reduced motion. */
function burst(from: HTMLElement) {
  const cs = getComputedStyle(from);
  const colors = ['--rq-cherry', '--rq-blush', '--rq-butter', '--rq-ink'].map(v => cs.getPropertyValue(v).trim()).filter(Boolean);
  const heart = confetti.shapeFromPath({ path: HEART });
  const base = { colors, disableForReducedMotion: true, origin: { y: 0.35 }, ticks: 110, gravity: 1.1, scalar: 1.1 };
  confetti({ ...base, particleCount: 26, spread: 75, startVelocity: 32, shapes: [heart] });
  confetti({ ...base, particleCount: 44, spread: 90, startVelocity: 36, shapes: ['circle'] });
}

/** Every ending is a win: trope from play style, no score anywhere, plus the first-date card. */
export default function ResultCard({ answers, seed, onSend, onReplay }: {
  answers: RqAnswer[]; seed: number; onSend: () => void; onReplay: () => void;
}) {
  const c = tally(answers);
  const t = tropeFor(c);
  const plan = datePlan(answers);
  // Tropes with several blurbs rotate; `seed` is drawn once per run when the quiz starts.
  const blurb = t.blurbs[seed % t.blurbs.length];
  const heading = useRef<HTMLHeadingElement>(null);
  const fired = useRef(false);
  const [copied, setCopied] = useState(false);
  const [copyErr, setCopyErr] = useState('');

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (fired.current || !heading.current) return;
    fired.current = true;
    burst(heading.current);
  }, []);

  const share = async () => {
    const text = `I got "${t.title}" on Aditya's Meet-cute.exe 🎬`;
    setCopyErr('');
    try {
      if (navigator.share) {
        await navigator.share({ text, url: RQ_URL });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${RQ_URL}`);
      setCopied(true);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return; // closed the share sheet
      setCopyErr("Couldn't copy here. Screenshot the card instead.");
    }
  };

  return (
    <>
      <div className={styles.poster}>
        <p className={`${styles.mono} ${styles.cherry}`}>the ending · you made it to the credits</p>
        <h2 ref={heading} className={styles.display} tabIndex={-1}>{t.title}</h2>
        <hr className={styles.rule} />
        <p className={styles.stats}>{statsLine(c)}</p>
        <p>{blurb}</p>
        <p className={styles.soft} style={{ margin: 0 }}>Finishing this is already a green flag.</p>
        <div className={styles.datecard}>
          <h3>our first date, written by your answers</h3>
          <dl className={styles.dl}>
            {plan.map(r => (
              <Fragment key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.text}<small>{r.note}</small></dd>
              </Fragment>
            ))}
          </dl>
        </div>
      </div>
      <div className={styles.stack} style={{ marginTop: 22 }}>
        <button type="button" className={`${styles.btn} ${styles.primary} ${styles.block}`} onClick={onSend}>
          Send this to Aditya
        </button>
        <p className={`${styles.hint} ${styles.sendHint}`}>He&apos;ll know exactly what to plan.</p>
        <div className={styles.row}>
          <button type="button" className={styles.btn} onClick={share}>{copied ? 'Copied' : 'Copy result'}</button>
          <button type="button" className={styles.btn} onClick={onReplay}>Play again</button>
        </div>
        <p className={styles.hint} role="status">{copyErr}</p>
      </div>
    </>
  );
}
