import { isAddress } from '@solana/kit';
import { checkRate } from '@/lib/ratelimit';
import { recordVote, VOTE_REASONS, type VoteReason } from '@/lib/store';

export async function POST(req: Request) {
  const rate = await checkRate(req.headers);
  if (!rate.ok) return Response.json({ error: 'busy' }, { status: 429, headers: { 'retry-after': String(rate.retryAfterSec) } });
  const body = (await req.json().catch(() => null)) as { mint?: unknown; helpful?: unknown; reason?: unknown } | null;
  const reason = body?.reason;
  if (!body || typeof body.mint !== 'string' || !isAddress(body.mint) || typeof body.helpful !== 'boolean' ||
    (reason !== undefined && !(VOTE_REASONS as readonly unknown[]).includes(reason))) {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  await recordVote(body.mint, body.helpful, reason as VoteReason | undefined);
  return Response.json({ ok: true });
}
