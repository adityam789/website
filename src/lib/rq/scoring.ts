import { RQ_PLATFORMS, RQ_QUESTIONS, RQ_TROPES, type RqPlatform, type RqQuestion, type RqTropeKey } from '../../data/rq';

/** Pure helpers shared by the /rq page and POST /api/rq (the server recomputes everything from raw answers). */
export type RqKind = 'match' | 'twist' | 'original';
/** What the client sends: exactly one of `choice` / `text`. */
export type RqAnswerInput = { qid: string; choice: number } | { qid: string; text: string };
/** A scored answer. `text` is set only for write-ins (kind "original"). */
export type RqAnswer = { qid: string; kind: RqKind; choice: number | null; text?: string };
export type RqTally = Record<RqKind, number>;

const BY_ID = new Map(RQ_QUESTIONS.map(q => [q.id, q]));

export const questionById = (qid: string) => BY_ID.get(qid);

export const isMatch = (q: RqQuestion, choice: number) => q.aditya.includes(choice);

/** Write-ins are allowed on every question except the guess round (q08). */
export const canWriteIn = (q: RqQuestion) => q.type !== 'guess';

export function scoreAnswer(q: RqQuestion, input: { choice: number } | { text: string }): RqAnswer {
  if ('text' in input) return { qid: q.id, kind: 'original', choice: null, text: input.text };
  return { qid: q.id, kind: isMatch(q, input.choice) ? 'match' : 'twist', choice: input.choice };
}

export function tally(answers: RqAnswer[]): RqTally {
  const c: RqTally = { match: 0, twist: 0, original: 0 };
  for (const a of answers) c[a.kind]++;
  return c;
}

/** First rule that applies wins (SPEC §6). */
export function tropeFor(c: RqTally): { key: RqTropeKey; title: string; blurbs: readonly string[] } {
  const key: RqTropeKey =
    c.match >= 8 ? 'written-in-the-stars'
      : c.original >= 3 ? 'main-character-energy'
        : c.twist >= 8 ? 'opposites-attract'
          : c.match >= c.twist ? 'slow-burn'
            : 'enemies-to-lovers';
  return { key, ...RQ_TROPES[key] };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "4 same-brain-cell moments · 6 plot twists · 2 originals", zero counts omitted. */
export function statsLine(c: RqTally) {
  return [
    c.match && plural(c.match, 'same-brain-cell moment', 'same-brain-cell moments'),
    c.twist && plural(c.twist, 'plot twist', 'plot twists'),
    c.original && plural(c.original, 'original', 'originals'),
  ].filter(Boolean).join(' · ');
}

const DATE_NOTES: Record<RqKind, string> = { match: 'we agree', twist: 'your pick', original: 'your idea' };

/** The visitor's answer as plain text (option text, or their write-in). */
export function answerText(a: RqAnswer) {
  if (a.kind === 'original') return a.text ?? '';
  const q = BY_ID.get(a.qid);
  return q && a.choice !== null ? q.options[a.choice] : '';
}

export type RqDateLine = { label: string; text: string; note: string };

/** "Our first date, written by your answers": Scene 1 = q01, Intermission = dessert stroll, Post-credits = q12. */
export function datePlan(answers: RqAnswer[]): RqDateLine[] {
  const line = (label: string, qid: string): RqDateLine | null => {
    const a = answers.find(x => x.qid === qid);
    return a ? { label, text: answerText(a), note: DATE_NOTES[a.kind] } : null;
  };
  return [
    line('Scene 1', 'q01'),
    { label: 'Intermission', text: 'Dessert stroll', note: 'non-negotiable' },
    line('Post-credits', 'q12'),
  ].filter((r): r is RqDateLine => r !== null);
}

export const joinPicks = (q: RqQuestion) => q.aditya.map(k => q.options[k]).join(' & ');

export const isPhonePlatform = (p: string) => p === 'whatsapp' || p === 'text';

export const isPlatform = (p: unknown): p is RqPlatform =>
  typeof p === 'string' && RQ_PLATFORMS.some(x => x.value === p);

/**
 * Normalizes a contact value for its platform, or returns null when it's invalid.
 * Same rules on client and server: handles 2–40 of [A-Za-z0-9._-] (leading @ stripped),
 * numbers 7–15 digits with optional +, "other" 2–60 printable characters.
 */
export function normalizeContact(platform: RqPlatform, raw: string): string | null {
  if (isPhonePlatform(platform)) {
    const digits = raw.replace(/[\s\-().]/g, '');
    return /^\+?\d{7,15}$/.test(digits) ? digits : null;
  }
  const v = raw.trim().replace(/^@/, '');
  if (platform === 'other') {
    return v.length >= 2 && v.length <= 60 && !/[\u0000-\u001f\u007f]/.test(v) ? v : null;
  }
  return /^[A-Za-z0-9._-]{2,40}$/.test(v) ? v : null;
}
