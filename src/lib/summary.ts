import { HARD_TO_SELL_USD, YOUNG_POOL_DAYS } from '@/lib/rules';
import type { TokenFacts } from '@/lib/types';

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * The case header's finding: two or three plain sentences built only from facts the page also shows.
 * Order on the page: who it is, what the creator can do, how it trades. At most two sentences after
 * the first; risky facts win over reassuring ones.
 */
export function summarize(f: TokenFacts, now: number, partial: boolean): string {
  const listed = f.coinId !== null;
  const name = f.name || f.symbol || 'This token';
  const who = partial
    ? 'Market data is still loading, so this shows only what Solana itself says.'
    : listed
      ? `This is ${name}, the token CoinGecko lists.`
      : f.sameNameAs
        ? `${name} is not listed on CoinGecko and shares its name with ${f.sameNameAs.name}, a different listed token.`
        : `${name} is not listed on CoinGecko.`;

  const powers = [
    f.mintAuthority === 'yes' && 'print more',
    f.freezeAuthority === 'yes' && (listed ? 'freeze tokens' : 'freeze yours'),
    f.token2022?.permanentDelegate && 'take tokens from your wallet',
  ].filter((p): p is string => !!p);
  const powersYes = powers.length ? `Its ${listed ? 'issuer' : 'creator'} can still ${list(powers)}.` : null;
  const powersNone = !powers.length && f.mintAuthority === 'no' && f.freezeAuthority === 'no' ? 'Its creator can no longer print more or freeze yours.' : null;

  const young = f.poolCreatedAt !== null && now - f.poolCreatedAt < YOUNG_POOL_DAYS * 86_400_000;
  const market = partial
    ? []
    : [
        !f.hasMarketData && 'Nothing trades it yet, so you may not be able to sell it.',
        f.launchComplete === false && 'It is still in its launch phase.',
        f.launchComplete !== false && young && 'It started trading in the last week.',
        f.liquidityUsd !== null && f.liquidityUsd < HARD_TO_SELL_USD && 'Its pools hold little money, so selling even a little could move the price.',
      ].filter((s): s is string => !!s);

  const picked = new Set([...(powersYes ? [powersYes] : []), ...market, ...(powersNone ? [powersNone] : [])].slice(0, 2));
  return [who, powersYes, powersNone, ...market].filter((s): s is string => !!s && (s === who || picked.has(s))).join(' ');
}
