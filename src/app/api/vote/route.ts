import { isAddress } from '@solana/kit';
import { checkRate } from '@/lib/ratelimit';
import { recordVote } from '@/lib/store';

export async function POST(req: Request) {
  const rate = await checkRate(req.headers);
  if (!rate.ok) return Response.json({ error: 'busy' }, { status: 429, headers: { 'retry-after': String(rate.retryAfterSec) } });
  const body = (await req.json().catch(() => null)) as { mint?: unknown; helpful?: unknown } | null;
  if (!body || typeof body.mint !== 'string' || !isAddress(body.mint) || typeof body.helpful !== 'boolean') {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  await recordVote(body.mint, body.helpful);
  return Response.json({ ok: true });
}
