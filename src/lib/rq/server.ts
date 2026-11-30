import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Server-only helpers for /api/rq: the signed start token (time trap), a best-effort
 * per-instance rate limiter, and HTML escaping. Nothing here ever logs contact data.
 */
const secret = () => process.env.RQ_TOKEN_SECRET ?? '';

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url');

export function issueStartToken(now = Date.now()) {
  const ts = String(now);
  return `${ts}.${sign(ts)}`;
}

/** Age of a valid token in ms, or null when it's missing, forged, or from the future. */
export function startTokenAge(token: unknown, now = Date.now()): number | null {
  if (typeof token !== 'string' || !secret()) return null;
  const [ts, mac] = token.split('.');
  if (!ts || !mac || !/^\d{10,16}$/.test(ts)) return null;
  const want = Buffer.from(sign(ts));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const age = now - Number(ts);
  return age >= 0 ? age : null;
}

const HOUR = 60 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();

/** Salted hash of the IP, so raw addresses are never held in memory. */
export function ipKey(ip: string) {
  return createHash('sha256').update(`${secret()}:${ip}`).digest('base64url');
}

/** Returns false once a key has 5 submissions in the last hour. Per-instance only (fine for v1). */
export function allowSubmission(key: string, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter(t => now - t < HOUR);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, ts] of hits) if (!ts.some(t => now - t < HOUR)) hits.delete(k);
  }
  return true;
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
