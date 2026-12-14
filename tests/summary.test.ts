import { describe, expect, test } from 'vitest';
import { OK_LIMIT, okLimit, summarize } from '@/lib/summary';
import type { TokenFacts } from '@/lib/types';

const base: TokenFacts = {
  address: 'x', name: 'USD Coin', symbol: 'USDC', coinId: 'usd-coin', listingKnown: true, gtVerified: false,
  mintAuthority: 'no', freezeAuthority: 'no', isHoneypot: 'unknown', token2022: null,
  top10Pct: null, liquidityUsd: null, priceUsd: null, poolCreatedAt: Date.now(),
  launchComplete: null, sameNameAs: null, market: 'checked', sources: {},
  lockedLiquidityPct: null, metadataMutable: 'unknown',
};

test('ok_limit_only_on_ok', () => {
  expect(OK_LIMIT).toBe("These checks don't see who controls pool money that isn't locked, who bought in the first moments, or custom program code.");
  expect(okLimit('ok')).toBe(OK_LIMIT);
  expect(okLimit('caution')).toBeNull();
  expect(okLimit('warning')).toBeNull();
  expect(okLimit('incomplete')).toBeNull();
});

describe('summarize', () => {
  test('says what was checked, never that it is listed', () => {
    expect(summarize(base)).toBe("The creator can't print more or freeze your tokens.");
    expect(summarize({ ...base, top10Pct: 88.2 })).toBe("The creator can't print more or freeze your tokens. The top 10 wallets hold 88%, which is usual for a listed token.");
  });

  test('known issuer controls lead the finding, with context for listed issuers', () => {
    expect(summarize({ ...base, mintAuthority: 'yes', freezeAuthority: 'yes' })).toBe(
      'The issuer can still print more and freeze tokens. Issuers of listed stablecoins usually keep these powers.',
    );
    expect(summarize({ ...base, coinId: null, freezeAuthority: 'yes' })).toBe('The issuer can still freeze tokens.');
  });

  test('incomplete checks still offer address verification', () => {
    expect(summarize({ ...base, coinId: null, listingKnown: false, market: 'unavailable', mintAuthority: 'unknown', freezeAuthority: 'unknown' })).toBe(
      'Use the full Solana address to verify this token.',
    );
  });
});
