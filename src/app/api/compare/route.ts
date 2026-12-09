import { isAddress } from '@solana/kit';
import { tokenInfo } from '@/lib/coingecko';
import { classifyInput } from '@/lib/input/classify';
import { checkRate } from '@/lib/ratelimit';
import { topListedOnSolana } from '@/lib/resolve';

/**
 * GET ?mint=&q=: the listed token a search most likely meant, when the opened token is not it.
 * The listed side always comes from CoinGecko here, so a crafted link can only compare against a real listing.
 */
export async function GET(req: Request) {
  const rate = await checkRate(req.headers);
  if (!rate.ok) return Response.json({ error: 'busy' }, { status: 429, headers: { 'retry-after': String(rate.retryAfterSec) } });
  const url = new URL(req.url);
  const mint = url.searchParams.get('mint') ?? '';
  const input = classifyInput(url.searchParams.get('q') ?? '');
  if (!isAddress(mint) || input.kind !== 'text') return Response.json({ error: 'invalid' }, { status: 400 });
  try {
    if ((await tokenInfo(mint)).value?.coinId) return Response.json({ match: null }); // listed itself: nothing to compare
    const top = await topListedOnSolana(input.query);
    return Response.json({ match: top && top.mint !== mint ? { mint: top.mint, name: top.name, symbol: top.symbol } : null });
  } catch {
    return Response.json({ match: null }); // best effort: the page works without it
  }
}
