import { useEffect, useRef } from 'react';
import Link from 'next/link';
import styles from '../../app/rq/rq.module.css';

export type DoneKind = 'sent' | 'anon' | 'private';

const COPY: Record<DoneKind, [string, string]> = {
  sent: ['Delivered.', "If I don't reply right away, assume I'm writing a paragraph."],
  anon: ['Mysterious. Respect.', 'Your answers are on their way. No contact attached, so the next move is yours.'],
  private: ['Kept between us.', "Nothing was sent. The movie's still good, though."],
};

export default function DoneCard({ kind, onReplay }: { kind: DoneKind; onReplay: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const [title, body] = COPY[kind];
  return (
    <div className={styles.poster}>
      <p className={`${styles.mono} ${styles.cherry}`}>roll credits</p>
      <h2 ref={heading} className={styles.display} tabIndex={-1}>{title}</h2>
      <hr className={styles.rule} />
      <p>{body}</p>
      <div className={styles.row} style={{ marginTop: 16 }}>
        <button type="button" className={styles.btn} onClick={onReplay}>Play again</button>
        <Link href="/" className={styles.btn}>Back to the site</Link>
      </div>
    </div>
  );
}
