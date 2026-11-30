import { useEffect, useRef } from 'react';
import styles from '../../app/rq/rq.module.css';

/** Poster hero. With a saved partial run it offers "Pick up at scene NN" first. */
export default function IntroCard({ resumeScene, onStart, onResume }: {
  resumeScene: number | null; onStart: () => void; onResume: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <div className={styles.poster}>
      <p className={`${styles.mono} ${styles.cherry}`}>a 12-scene quiz by aditya · ~3 min</p>
      <h2 ref={heading} className={styles.display} tabIndex={-1}>Do we have <em>chemistry?</em></h2>
      <hr className={styles.rule} />
      <p>Pick your answer, then see mine. Matches fill the chemistry meter. Plot twists make better movies.</p>
      <div className={styles.stack} style={{ marginTop: 18 }}>
        {resumeScene !== null ? (
          <>
            <button type="button" className={`${styles.btn} ${styles.primary} ${styles.block}`} onClick={onResume}>
              Pick up at scene {String(resumeScene).padStart(2, '0')}
            </button>
            <button type="button" className={`${styles.btn} ${styles.block}`} onClick={onStart}>Start over</button>
          </>
        ) : (
          <button type="button" className={`${styles.btn} ${styles.primary} ${styles.block}`} onClick={onStart}>Start the movie</button>
        )}
      </div>
      <p className={`${styles.mono} ${styles.soft}`} style={{ margin: '16px 0 0' }}>no trackers · nothing is sent unless you hit send</p>
    </div>
  );
}
