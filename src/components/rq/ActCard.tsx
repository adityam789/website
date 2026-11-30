import { useEffect, useRef } from 'react';
import { RQ_ACTS } from '../../data/rq';
import styles from '../../app/rq/rq.module.css';

/** Full-screen act title card. Focus lands on the CTA so Enter rolls straight into the act. */
export default function ActCard({ act, loading, onGo }: { act: 1 | 2 | 3; loading: string; onGo: () => void }) {
  const a = RQ_ACTS[act];
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus({ preventScroll: true }), [act]);
  return (
    <div className={styles.poster}>
      <p className={`${styles.mono} ${styles.cherry} ${styles.actNum}`}>{a.num}</p>
      <h2 className={styles.display}>{a.title}</h2>
      <hr className={styles.rule} />
      <p>{a.sub}</p>
      <p className={`${styles.mono} ${styles.soft} ${styles.caret}`} aria-hidden="true">{loading}</p>
      <button ref={btn} type="button" className={`${styles.btn} ${styles.primary} ${styles.block}`} style={{ marginTop: 10 }} onClick={onGo}>
        Roll camera
      </button>
    </div>
  );
}
