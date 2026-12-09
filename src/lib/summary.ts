import type { TokenFacts, Verdict } from '@/lib/types';

export const VERDICT_LABEL: Record<Verdict['level'] | 'incomplete', string> = {
  ok: 'No red flags found',
  caution: 'Caution',
  warning: 'Warning',
  incomplete: 'Check incomplete',
};

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** A fallback finding for reports without a warning or caution reason. */
export function summarize(f: TokenFacts): string {
  const who = f.coinId ? 'CoinGecko lists this mint.' : '';

  const powers = [
    f.mintAuthority === 'yes' && 'print more',
    f.freezeAuthority === 'yes' && 'freeze tokens',
    f.token2022?.permanentDelegate && 'take tokens from your wallet',
  ].filter((p): p is string => !!p);
  const controls = powers.length ? `The issuer can still ${list(powers)}.` : '';
  return [controls, who].filter(Boolean).join(' ') || 'Use the full Solana address to verify this token.';
}
