import { issueStartToken } from '../../../../lib/rq/server';

export const dynamic = 'force-dynamic';

/** Issues the HMAC-signed start timestamp that POST /api/rq checks (time trap against bots). */
export function GET() {
  return Response.json({ token: issueStartToken() }, { headers: { 'Cache-Control': 'no-store' } });
}
