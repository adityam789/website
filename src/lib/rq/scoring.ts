import { RQ_PLATFORMS, RQ_QUESTIONS, RQ_TROPES, type RqPlatform, type RqQuestion } from '../../data/rq';

/** Pure helpers shared by the /rq page and POST /api/rq (the server never trusts a client score). */
export type RqAnswer = { qid: string; choice: number };

const BY_ID = new Map(RQ_QUESTIONS.map(q => [q.id, q]));

export const questionById = (qid: string) => BY_ID.get(qid);

export const isMatch = (q: RqQuestion, choice: number) => q.aditya.includes(choice);

export function countMatches(answers: RqAnswer[]) {
  return answers.filter(a => {
    const q = BY_ID.get(a.qid);
    return q ? isMatch(q, a.choice) : false;
  }).length;
}

export const tropeFor = (matches: number) => RQ_TROPES.find(t => matches >= t.min) ?? RQ_TROPES[RQ_TROPES.length - 1];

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
