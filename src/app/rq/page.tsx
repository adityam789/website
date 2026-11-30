'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { RQ_LOADING, RQ_MATCH_LINES, RQ_ORIGINAL_LINES, RQ_QUESTIONS, RQ_TWIST_LINES } from '../../data/rq';
import { scoreAnswer, type RqAnswer, type RqAnswerInput } from '../../lib/rq/scoring';
import QuizHeader from '../../components/rq/QuizHeader';
import IntroCard from '../../components/rq/IntroCard';
import ActCard from '../../components/rq/ActCard';
import QuestionCard from '../../components/rq/QuestionCard';
import ResultCard from '../../components/rq/ResultCard';
import SendForm from '../../components/rq/SendForm';
import DoneCard, { type DoneKind } from '../../components/rq/DoneCard';
import styles from './rq.module.css';

type Screen =
  | { name: 'intro' }
  | { name: 'act'; act: 1 | 2 | 3 }
  | { name: 'question' }
  | { name: 'result' }
  | { name: 'send' }
  | { name: 'done'; kind: DoneKind };

type Saved = { i: number; answers: RqAnswer[]; startedAt: string | null; token: string | null };

const TOTAL = RQ_QUESTIONS.length;
const STORE_KEY = 'rq-progress-v2'; // v2: answers carry kind + optional write-in text
const pickOne = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

function writeSaved(s: Saved) {
  try { sessionStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch { /* storage blocked: resume just won't work */ }
}
function clearSaved() {
  try { sessionStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
}
const readSavedRaw = () => {
  try { return sessionStorage.getItem(STORE_KEY); } catch { return null; }
};
function parseSaved(raw: string | null): Saved | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Saved;
    return Array.isArray(v.answers) && v.answers.length > 0 && v.answers.length < TOTAL ? v : null;
  } catch {
    return null;
  }
}
const noSubscribe = () => () => {};

async function fetchStartToken(): Promise<string | null> {
  try {
    const r = await fetch('/api/rq/start', { cache: 'no-store' });
    if (!r.ok) return null;
    const { token } = (await r.json()) as { token?: string };
    return typeof token === 'string' ? token : null;
  } catch {
    return null;
  }
}

/** Meet-cute.exe: intro → act → question ×4 (×3 acts) → result → send → done. */
export default function RqPage() {
  const [screen, setScreen] = useState<Screen>({ name: 'intro' });
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<RqAnswer[]>([]);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [line, setLine] = useState('');
  const [seed, setSeed] = useState(0);
  const token = useRef<string | null>(null);

  // Partial run from this tab's session (read on the client only; the server snapshot is "none").
  const savedRaw = useSyncExternalStore(noSubscribe, readSavedRaw, () => null);
  const saved = screen.name === 'intro' ? parseSaved(savedRaw) : null;

  const screenKey = screen.name === 'act' ? `act-${screen.act}` : screen.name === 'question' ? `q-${i}` : screen.name;
  useEffect(() => { window.scrollTo({ top: 0 }); }, [screenKey]);

  const loadToken = useCallback(() => {
    token.current = null;
    fetchStartToken().then(t => { token.current = t; });
  }, []);

  const start = useCallback(() => {
    clearSaved();
    setI(0);
    setAnswers([]);
    setStartedAt(new Date().toISOString());
    setSeed(Math.floor(Math.random() * RQ_LOADING.length));
    loadToken();
    setScreen({ name: 'act', act: 1 });
  }, [loadToken]);

  const resume = () => {
    if (!saved) return start();
    setI(saved.answers.length);
    setAnswers(saved.answers);
    setStartedAt(saved.startedAt);
    setSeed(Math.floor(Math.random() * RQ_LOADING.length));
    if (saved.token) token.current = saved.token;
    else loadToken();
    setScreen({ name: 'question' });
  };

  const answer = useCallback((input: { choice: number } | { text: string }) => {
    if (answers.length > i) return; // already answered: options are locked
    const q = RQ_QUESTIONS[i];
    const a = scoreAnswer(q, input);
    const nextAnswers = [...answers, a];
    setLine(
      a.kind === 'match' ? pickOne(RQ_MATCH_LINES)
        : a.kind === 'original' ? pickOne(RQ_ORIGINAL_LINES)
          : (q.twistLine ?? pickOne(RQ_TWIST_LINES)),
    );
    setAnswers(nextAnswers);
    writeSaved({ i, answers: nextAnswers, startedAt, token: token.current });
  }, [answers, i, startedAt]);

  const next = () => {
    if (answers.length <= i) return; // guard against double activation
    const ni = i + 1;
    setI(ni);
    if (ni >= TOTAL) {
      clearSaved();
      setScreen({ name: 'result' });
    } else if (ni === 4 || ni === 8) {
      setScreen({ name: 'act', act: ni === 4 ? 2 : 3 });
    } else {
      setScreen({ name: 'question' });
    }
  };

  const getStartToken = async () => token.current ?? (token.current = await fetchStartToken());

  const showHeader = screen.name === 'act' || screen.name === 'question' || screen.name === 'result';
  const q = RQ_QUESTIONS[Math.min(i, TOTAL - 1)];
  const current = answers[i];

  return (
    <div className={styles.shell}>
      <h1 className={styles.sr}>Meet-cute.exe, a relationship quiz by Aditya</h1>
      {showHeader && <QuizHeader answers={answers} current={screen.name === 'result' ? -1 : i} total={TOTAL} />}
      <section key={screenKey} className={styles.screen}>
        {screen.name === 'intro' && (
          <IntroCard resumeScene={saved ? saved.answers.length + 1 : null} onStart={start} onResume={resume} />
        )}
        {screen.name === 'act' && (
          <ActCard act={screen.act} loading={RQ_LOADING[(screen.act - 1 + seed) % RQ_LOADING.length]} onGo={() => setScreen({ name: 'question' })} />
        )}
        {screen.name === 'question' && (
          <QuestionCard
            q={q}
            answer={current ?? null}
            line={line}
            last={i === TOTAL - 1}
            onAnswer={answer}
            onNext={next}
          />
        )}
        {screen.name === 'result' && (
          <ResultCard answers={answers} onSend={() => setScreen({ name: 'send' })} onReplay={start} />
        )}
        {screen.name === 'send' && (
          <SendForm
            answers={answers.map((a): RqAnswerInput => (a.kind === 'original' ? { qid: a.qid, text: a.text ?? '' } : { qid: a.qid, choice: a.choice ?? 0 }))}
            startedAt={startedAt}
            getStartToken={getStartToken}
            onDone={kind => setScreen({ name: 'done', kind })}
          />
        )}
        {screen.name === 'done' && <DoneCard kind={screen.kind} onReplay={start} />}
      </section>
    </div>
  );
}
