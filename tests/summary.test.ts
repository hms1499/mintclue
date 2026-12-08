import { describe, expect, test } from 'vitest';
import { summarize } from '@/lib/summary';
import type { TokenFacts } from '@/lib/types';

const base: TokenFacts = {
  address: 'x', name: 'USD Coin', symbol: 'USDC', coinId: 'usd-coin', listingKnown: true, gtVerified: false,
  mintAuthority: 'no', freezeAuthority: 'no', isHoneypot: 'unknown', token2022: null,
  top10Pct: null, liquidityUsd: null, priceUsd: null, poolCreatedAt: Date.now(),
  launchComplete: null, sameNameAs: null, market: 'checked', sources: {},
};

describe('summarize', () => {
  test('a recent reference pool does not date the token', () => {
    expect(summarize(base)).toBe('CoinGecko lists this mint.');
  });

  test('known issuer controls lead the finding', () => {
    expect(summarize({ ...base, mintAuthority: 'yes', freezeAuthority: 'yes' })).toBe(
      'The issuer can still print more and freeze tokens. CoinGecko lists this mint.',
    );
  });

  test('incomplete checks still offer address verification', () => {
    expect(summarize({ ...base, coinId: null, listingKnown: false, market: 'unavailable' })).toBe(
      'Use the full Solana address to verify this token.',
    );
  });
});
