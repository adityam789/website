import { Resend } from 'resend';
import { RQ_QUESTIONS, RQ_PLATFORMS, RQ_WRITE_IN_MAX } from '../../../data/rq';
import {
  answerText, canWriteIn, datePlan, isPlatform, joinPicks, normalizeContact, questionById, scoreAnswer, tally, tropeFor,
  type RqAnswer, type RqTally,
} from '../../../lib/rq/scoring';
import { allowSubmission, escapeHtml, ipKey, startTokenAge } from '../../../lib/rq/server';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 8 * 1024;
const MIN_AGE_MS = 30 * 1000;
const ALLOWED = new Set(['nickname', 'contact', 'note', 'answers', 'startedAt', 'submittedAt', 'formMs', 'startToken', 'website']);

type Submission = {
  nickname: string;
  contact: { platform: (typeof RQ_PLATFORMS)[number]['value']; value: string } | null;
  note: string;
  answers: RqAnswer[];
  startedAt: string | null;
  submittedAt: string | null;
};

const ok = () => Response.json({ ok: true });
const invalid = () => Response.json({ ok: false, error: 'invalid' }, { status: 400 });

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const optStr = (v: unknown, max: number) => v === undefined || v === null || (typeof v === 'string' && v.length <= max);
const isoOrNull = (v: unknown) => (typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v)) ? v : null);

/** Strict shape check. Returns null on anything unexpected (unknown fields, bad types, wrong answer set). */
function parse(body: unknown): Submission | null {
  if (!isObj(body)) return null;
  if (Object.keys(body).some(k => !ALLOWED.has(k))) return null;
  const { nickname, contact, note, answers, startedAt, submittedAt, formMs } = body;

  if (typeof nickname !== 'string') return null;
  const nick = nickname.trim();
  if (nick.length < 1 || nick.length > 40) return null;
  if (!optStr(note, 500) || !optStr(startedAt, 40) || !optStr(submittedAt, 40)) return null;
  if (formMs !== undefined && (typeof formMs !== 'number' || !Number.isFinite(formMs))) return null;

  let c: Submission['contact'] = null;
  if (contact !== null && contact !== undefined) {
    if (!isObj(contact) || Object.keys(contact).some(k => k !== 'platform' && k !== 'value')) return null;
    if (!isPlatform(contact.platform) || typeof contact.value !== 'string' || contact.value.length > 60) return null;
    const value = normalizeContact(contact.platform, contact.value);
    if (!value) return null;
    c = { platform: contact.platform, value };
  }

  if (!Array.isArray(answers) || answers.length !== RQ_QUESTIONS.length) return null;
  const seen = new Set<string>();
  const clean: RqAnswer[] = [];
  for (const a of answers) {
    if (!isObj(a) || Object.keys(a).some(k => k !== 'qid' && k !== 'choice' && k !== 'text')) return null;
    const q = typeof a.qid === 'string' ? questionById(a.qid) : undefined;
    if (!q || seen.has(q.id)) return null;
    const hasChoice = a.choice !== undefined;
    const hasText = a.text !== undefined;
    if (hasChoice === hasText) return null; // exactly one of choice / text
    if (hasChoice) {
      if (typeof a.choice !== 'number' || !Number.isInteger(a.choice) || a.choice < 0 || a.choice >= q.options.length) return null;
      clean.push(scoreAnswer(q, { choice: a.choice }));
    } else {
      if (!canWriteIn(q) || typeof a.text !== 'string') return null;
      const text = a.text.trim();
      if (text.length < 1 || text.length > RQ_WRITE_IN_MAX) return null;
      clean.push(scoreAnswer(q, { text }));
    }
    seen.add(q.id);
  }

  return {
    nickname: nick,
    contact: c,
    note: typeof note === 'string' ? note.trim() : '',
    answers: clean,
    startedAt: isoOrNull(startedAt),
    submittedAt: isoOrNull(submittedAt),
  };
}

function clientIp(req: Request) {
  const h = req.headers;
  return h.get('x-nf-client-connection-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? h.get('x-real-ip') ?? 'unknown';
}

const platformLabel = (p: string) => RQ_PLATFORMS.find(x => x.value === p)?.label ?? p;

const MARK = { match: '✓', twist: '↺', original: '✎' } as const;

function buildEmail(s: Submission, c: RqTally, tropeTitle: string) {
  const byId = new Map(s.answers.map(a => [a.qid, a]));
  const rows = RQ_QUESTIONS.map(q => {
    const a = byId.get(q.id)!;
    const theirs = a.kind === 'original' ? `✎ “${answerText(a)}”` : answerText(a);
    return { scene: q.scene, prompt: q.prompt, theirs, mine: joinPicks(q), mark: MARK[a.kind] };
  });
  const plan = datePlan(s.answers);
  const contactText = s.contact ? `${platformLabel(s.contact.platform)}: ${s.contact.value}` : 'no contact, stayed mysterious';
  const tallyText = `${c.match} match · ${c.twist} twist · ${c.original} original`;
  const e = escapeHtml;

  const subject = `🎬 Meet-cute.exe: ${s.nickname.replace(/[\r\n]+/g, ' ')} · ${tropeTitle}`;

  const text = [
    `Nickname: ${s.nickname}`,
    `Contact: ${contactText}`,
    `Note: ${s.note || '(none)'}`,
    `Trope: ${tropeTitle}`,
    '',
    'Our first date, written by their answers:',
    ...plan.map(r => `  ${r.label}: ${r.text} (${r.note})`),
    '',
    tallyText,
    '',
    ...rows.map(r => `${String(r.scene).padStart(2, '0')}. ${r.prompt}\n    them: ${r.theirs}\n    you:  ${r.mine}  ${r.mark}`),
    '',
    `Started: ${s.startedAt ?? 'unknown'}`,
    `Submitted: ${s.submittedAt ?? 'unknown'}`,
    `Received: ${new Date().toISOString()}`,
  ].join('\n');

  const td = 'padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top;';
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.45;color:#231A16;max-width:640px">
<p style="margin:0 0 4px"><b>Nickname:</b> ${e(s.nickname)}</p>
<p style="margin:0 0 4px"><b>Contact:</b> ${e(contactText)}</p>
<p style="margin:0 0 4px"><b>Note:</b> ${s.note ? e(s.note).replace(/\n/g, '<br>') : '<i>(none)</i>'}</p>
<p style="margin:0 0 16px"><b>Trope:</b> ${e(tropeTitle)}</p>
<div style="border:1.5px dashed #231A16;border-radius:12px;padding:12px 14px;margin:0 0 16px">
<p style="margin:0 0 8px;font-family:monospace;font-size:13px;color:#C81E35">our first date, written by their answers</p>
${plan.map(r => `<p style="margin:0 0 4px"><span style="font-family:monospace;font-size:13px;color:#5A4A42">${e(r.label)}</span> &nbsp;<b>${e(r.text)}</b> <span style="font-family:monospace;font-size:12px;color:#5A4A42">${e(r.note)}</span></p>`).join('\n')}
</div>
<p style="margin:0 0 12px;font-family:monospace;font-size:13px">${e(tallyText)}</p>
<table style="border-collapse:collapse;width:100%;font-size:14px">
<thead><tr><th align="left" style="${td}">Question</th><th align="left" style="${td}">Their answer</th><th align="left" style="${td}">Your pick(s)</th><th style="${td}"></th></tr></thead>
<tbody>${rows.map(r => `<tr><td style="${td}">${r.scene}. ${e(r.prompt)}</td><td style="${td}">${e(r.theirs)}</td><td style="${td}">${e(r.mine)}</td><td style="${td}">${r.mark}</td></tr>`).join('')}</tbody>
</table>
<p style="margin:16px 0 0;font-size:13px;color:#5A4A42">Started ${e(s.startedAt ?? 'unknown')} · submitted ${e(s.submittedAt ?? 'unknown')}</p>
</div>`;

  return { subject, text, html };
}

/** Receives a finished quiz, re-scores it (kinds, tally, trope, date plan) from src/data/rq.ts, and emails it to Aditya. Nothing is stored. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > MAX_BYTES) return invalid();

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return invalid();
  }

  // Honeypot: pretend it worked and drop it.
  if (isObj(body) && typeof body.website === 'string' && body.website !== '') return ok();

  const sub = parse(body);
  if (!sub) return invalid();

  // Time trap: missing, forged or too-fresh tokens are dropped silently.
  const age = startTokenAge(isObj(body) ? body.startToken : undefined);
  if (age === null || age < MIN_AGE_MS) return ok();

  if (!allowSubmission(ipKey(clientIp(req)))) {
    return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  }

  const c = tally(sub.answers);
  const trope = tropeFor(c);

  const { RESEND_API_KEY, RQ_TO_EMAIL, RQ_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !RQ_TO_EMAIL || !RQ_FROM_EMAIL) {
    console.error('[rq] email not configured');
    return Response.json({ ok: false }, { status: 500 });
  }

  const { subject, text, html } = buildEmail(sub, c, trope.title);
  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({ from: RQ_FROM_EMAIL, to: RQ_TO_EMAIL, subject, text, html });
    if (error) throw new Error(error.name);
  } catch (err) {
    console.error('[rq] send failed', err instanceof Error ? err.message : 'unknown');
    return Response.json({ ok: false }, { status: 500 });
  }

  console.log('[rq]', JSON.stringify({ ok: true, matches: c.match, hasContact: sub.contact !== null }));
  return ok();
}
