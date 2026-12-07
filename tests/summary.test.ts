import { describe, expect, test } from 'vitest';
import { summarize } from '@/lib/summary';
import type { TokenFacts } from '@/lib/types';

const NOW = Date.UTC(2026, 11, 7);
const base: TokenFacts = {
  address: 'x', name: 'Token', symbol: 'TKN', coinId: null, gtVerified: false,
  mintAuthority: 'no', freezeAuthority: 'no', isHoneypot: 'no', token2022: null,
  top10Pct: 20, liquidityUsd: 50_000, priceUsd: 1, poolCreatedAt: NOW - 100 * 86_400_000, topPool: 'p',
  launchComplete: null, sameNameAs: null, hasMarketData: true, sources: {},
};
const f = (o: Partial<TokenFacts>) => ({ ...base, ...o });

describe('summarize', () => {
  test('listed_token_without_powers', () => {
    expect(summarize(f({ name: 'OFFICIAL TRUMP', coinId: 'official-trump' }), NOW, false)).toBe(
      'This is OFFICIAL TRUMP, the token CoinGecko lists. Its creator can no longer print more or freeze yours.',
    );
  });

  test('listed_issuer_powers', () => {
    expect(summarize(f({ name: 'USD Coin', coinId: 'usd-coin', mintAuthority: 'yes', freezeAuthority: 'yes' }), NOW, false)).toBe(
      'This is USD Coin, the token CoinGecko lists. Its issuer can still print more and freeze tokens.',
    );
  });

  test('unlisted_same_name_launch_phase_hard_to_sell', () => {
    const s = summarize(
      f({ name: 'Moon Cat', sameNameAs: { coinId: 'mc', name: 'Moon Cat Coin', rank: 900, mint: null }, launchComplete: false, liquidityUsd: 4_000 }),
      NOW,
      false,
    );
    expect(s).toBe('This is not the Moon Cat Coin that CoinGecko lists. It only shares its name. Its creator can no longer print more or freeze yours. It is still in its launch phase.');
  });

  test('summary_copied_address', () => {
    const s = summarize(
      f({ address: '6p6xAAAAAAAAGiPN', name: 'OFFICIAL TRUMP', sameNameAs: { coinId: 'official-trump', name: 'OFFICIAL TRUMP', rank: 133, mint: '6p6xBBBBBBBBGiPN' } }),
      NOW,
      false,
    );
    expect(s.startsWith('This is not the OFFICIAL TRUMP that CoinGecko lists. It copies the name and the first and last characters of its address.')).toBe(true);
  });

  test('unlisted_creator_powers_and_young', () => {
    const s = summarize(f({ name: 'Nova', mintAuthority: 'yes', token2022: { permanentDelegate: true, transferFeeBps: null, transferHook: false, defaultFrozen: false, nonTransferable: false }, poolCreatedAt: NOW - 2 * 86_400_000 }), NOW, false);
    expect(s).toBe('Nova is not listed on CoinGecko. Its creator can still print more and take tokens from your wallet. It started trading in the last week.');
  });

  test('no_market', () => {
    expect(summarize(f({ name: 'Ghost', hasMarketData: false, liquidityUsd: null, poolCreatedAt: null }), NOW, false)).toBe(
      'Ghost is not listed on CoinGecko. Its creator can no longer print more or freeze yours. Nothing trades it yet, so you may not be able to sell it.',
    );
  });

  test('unknown_powers_skipped_and_name_fallback', () => {
    expect(summarize(f({ name: '', symbol: '', mintAuthority: 'unknown', freezeAuthority: 'unknown' }), NOW, false)).toBe('This token is not listed on CoinGecko.');
  });

  test('partial', () => {
    expect(summarize(f({ name: 'USD Coin', mintAuthority: 'yes', freezeAuthority: 'no' }), NOW, true)).toBe(
      'Market data is still loading, so this shows only what Solana itself says. Its creator can still print more.',
    );
  });
});
