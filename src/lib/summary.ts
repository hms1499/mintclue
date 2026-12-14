import type { TokenFacts, Verdict } from '@/lib/types';

export const OK_LIMIT = "These checks don't see who controls pool money that isn't locked, who bought in the first moments, or custom program code.";

export function okLimit(level: Verdict['level'] | 'incomplete'): string | null {
  return level === 'ok' ? OK_LIMIT : null;
}

export const VERDICT_LABEL: Record<Verdict['level'] | 'incomplete', string> = {
  ok: 'No red flags found',
  caution: 'Caution',
  warning: 'Warning',
  incomplete: 'Check incomplete',
};

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** Note codes the fallback finding already states; the page should not repeat them. */
export const SUMMARIZED_NOTES = ['freeze_authority', 'permanent_delegate', 'listed_concentrated'] as const;

/**
 * A fallback finding for reports without a warning or caution reason: what was checked, never "it is listed"
 * (listed must not read as safe).
 */
export function summarize(f: TokenFacts): string {
  const listed = f.coinId !== null;
  const powers = [
    f.mintAuthority === 'yes' && 'print more',
    f.freezeAuthority === 'yes' && 'freeze tokens',
    f.token2022?.permanentDelegate && 'take tokens from your wallet',
  ].filter((p): p is string => !!p);
  const controls = powers.length
    ? `The issuer can still ${list(powers)}.${listed ? ' Issuers of listed stablecoins usually keep these powers.' : ''}`
    : f.mintAuthority === 'no' && f.freezeAuthority === 'no' ? "The creator can't print more or freeze your tokens." : '';
  const holders = listed && f.top10Pct !== null && f.top10Pct > 50 ? `The top 10 wallets hold ${Math.round(f.top10Pct)}%, which is usual for a listed token.` : '';
  return [controls, holders].filter(Boolean).join(' ') || 'Use the full Solana address to verify this token.';
}
