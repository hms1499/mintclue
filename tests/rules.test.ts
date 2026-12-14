import { describe, expect, test } from 'vitest';
import { evaluate } from '@/lib/rules';
import type { TokenFacts } from '@/lib/types';

const NOW = Date.UTC(2026, 11, 7);
const DAY = 86_400_000;

const base: TokenFacts = {
  address: 'x', name: 'Token', symbol: 'TKN', coinId: null, listingKnown: true, gtVerified: false,
  mintAuthority: 'no', freezeAuthority: 'no', isHoneypot: 'no', token2022: null,
  top10Pct: 20, liquidityUsd: 50_000, priceUsd: 1, poolCreatedAt: NOW - 100 * DAY,
  launchComplete: null, sameNameAs: null, market: 'checked', sources: {},
  lockedLiquidityPct: null, metadataMutable: 'unknown',
};
const facts = (o: Partial<TokenFacts>): TokenFacts => ({ ...base, ...o });
const codes = (rs: { code: string }[]) => rs.map((r) => r.code);
const t22 = { permanentDelegate: false, transferFeeBps: null, transferHook: false, defaultFrozen: false, nonTransferable: false, metadataUpdatable: null };

// Literal facts from the spec's required cases (section 7).
const OFFICIAL_TRUMP = facts({ name: 'OFFICIAL TRUMP', symbol: 'TRUMP', coinId: 'official-trump', gtVerified: true, top10Pct: 92, liquidityUsd: 300_000_000, launchComplete: null });
const USDC = facts({ name: 'USDC', symbol: 'USDC', coinId: 'usd-coin', mintAuthority: 'yes', freezeAuthority: 'yes', top10Pct: 60, liquidityUsd: 900_000_000 });
const FRESH_PUMP = facts({ name: 'Moon Cat', symbol: 'MCAT', poolCreatedAt: NOW - 2 * 3_600_000, launchComplete: false, liquidityUsd: 6_000, top10Pct: 95 });
const WBTC = facts({ name: 'Wrapped BTC (Wormhole)', symbol: 'BTC', coinId: 'wrapped-btc-wormhole', sameNameAs: { coinId: 'bitcoin', name: 'Bitcoin', rank: 1, mint: null } });
const PYUSD = facts({ name: 'PayPal USD', symbol: 'PYUSD', coinId: 'paypal-usd', mintAuthority: 'yes', freezeAuthority: 'yes', token2022: { ...t22, permanentDelegate: true, transferHook: true, transferFeeBps: 0 } });

describe('evaluate: required cases', () => {
  test('official_trump_not_warning', () => {
    const v = evaluate(OFFICIAL_TRUMP, NOW);
    expect(v.level).not.toBe('warning');
    expect(codes(v.notes)).toContain('listed_concentrated');
  });

  test('usdc_ok', () => {
    const v = evaluate(USDC, NOW);
    expect(v.level).toBe('ok');
    expect(codes(v.notes)).toContain('freeze_authority');
    expect(codes(v.reasons)).not.toContain('mint_authority');
  });

  test('fresh_pump_warning', () => {
    const v = evaluate(FRESH_PUMP, NOW);
    expect(v.level).toBe('warning');
    expect(codes(v.reasons)).toContain('hard_to_sell');
  });

  test('wbtc_listed_shared_symbol_not_warning', () => {
    const v = evaluate(WBTC, NOW);
    expect(v.level).not.toBe('warning');
    const note = v.notes.find((n) => n.code === 'same_name');
    expect(note?.severity).toBe('info');
  });

  test('pyusd_not_warning', () => {
    const v = evaluate(PYUSD, NOW);
    expect(v.level).not.toBe('warning');
    expect(codes(v.notes)).toEqual(expect.arrayContaining(['permanent_delegate', 'transfer_hook']));
    expect(codes(v.reasons)).not.toContain('transfer_fee'); // 0 bps
  });
});

describe('evaluate: reasons carry numbers', () => {
  test('hard_to_sell_has_amount', () => {
    const v = evaluate(facts({ liquidityUsd: 4422 }), NOW);
    expect(v.reasons.find((r) => r.code === 'hard_to_sell')?.text).toBe('The main trading pool holds $4,422, so it may be hard to sell');
  });
  test('concentration_has_percent', () => {
    const v = evaluate(facts({ launchComplete: true, top10Pct: 95.2, poolCreatedAt: NOW - DAY }), NOW);
    expect(v.reasons.find((r) => r.code === 'young_concentrated')?.text).toBe('The main trading pool is new. The top 10 holders have 95% of the token');
    const listed = evaluate(facts({ coinId: 'c', top10Pct: 88.07 }), NOW);
    expect(listed.notes.find((r) => r.code === 'listed_concentrated')?.text).toBe('10 wallets hold 88%. For listed tokens these are usually team, treasury or exchange wallets');
  });
  test('same_name_has_rank', () => {
    const v = evaluate(facts({ sameNameAs: { coinId: 'official-trump', name: 'Official Trump', rank: 133, mint: 'm' } }), NOW);
    expect(v.reasons.find((r) => r.code === 'same_name')?.text).toBe('This is not the Official Trump listed on CoinGecko (rank 133). It only shares the ticker');
    const listed = evaluate(facts({ coinId: 'c', sameNameAs: { coinId: 'official-trump', name: 'Official Trump', rank: 133, mint: 'm' } }), NOW);
    expect(listed.notes.find((r) => r.code === 'same_name')?.text).toBe('Shares the ticker of Official Trump (rank 133) on CoinGecko');
  });

  test('lookalike_leads_other_warnings', () => {
    const v = evaluate(facts({ freezeAuthority: 'yes', sameNameAs: { coinId: 'bonk', name: 'Bonk', rank: 161, mint: 'm' } }), NOW);
    expect(codes(v.reasons).slice(0, 2)).toEqual(['same_name', 'freeze_authority']);
  });
});

describe('evaluate: review focus', () => {
  test('listed_small_pool_cautions', () => {
    // TrumpWars on 2026-12-14: listed, a $15,940 main pool, down 70% in 30 days, read "No red flags found".
    for (const liquidityUsd of [9_999, 15_940, 49_999]) {
      const v = evaluate(facts({ coinId: 'c', liquidityUsd }), NOW);
      expect(v.level).toBe('caution');
      expect(codes(v.reasons)).toEqual(['hard_to_sell']);
    }
    expect(evaluate(facts({ coinId: 'c', liquidityUsd: 50_000 }), NOW).level).toBe('ok');
    // The higher bar is for listed tokens only: an unlisted pool this size already cautions as self-reported.
    expect(codes(evaluate(facts({ liquidityUsd: 15_940 }), NOW).reasons)).toEqual(['unverified_pool_size', 'not_listed']);
  });

  test('unlisted_huge_reserve_is_not_ok', () => {
    const v = evaluate(facts({ name: 'Bitcoin', symbol: 'BTC', liquidityUsd: 1.6e9 }), NOW);
    expect(v.level).not.toBe('ok');
    expect(codes(v.reasons)).toContain('unverified_pool_size');
  });

  test('unlisted_same_name_warns', () => {
    const v = evaluate(facts({ symbol: 'TRUMP', sameNameAs: { coinId: 'official-trump', name: 'Official Trump', rank: 50, mint: 'm' } }), NOW);
    const r = v.reasons.find((x) => x.code === 'same_name');
    expect(r?.severity).toBe('warning');
    expect(r?.text).toContain('Official Trump');
  });

  test('launch_phase_hides_concentration', () => {
    const v = evaluate(facts({ launchComplete: false, top10Pct: 95, poolCreatedAt: NOW - DAY }), NOW);
    expect(codes([...v.reasons, ...v.notes])).not.toContain('young_concentrated');
    expect(codes(v.reasons)).toContain('launch_phase');
  });

  test('young_concentrated_after_launch', () => {
    const v = evaluate(facts({ launchComplete: true, top10Pct: 80, poolCreatedAt: NOW - 3 * DAY }), NOW);
    expect(codes(v.reasons)).toContain('young_concentrated');
    const old = evaluate(facts({ launchComplete: true, top10Pct: 80, poolCreatedAt: NOW - 8 * DAY }), NOW);
    expect(codes(old.reasons)).not.toContain('young_concentrated');
  });

  test('unlisted_concentrated_old_or_unknown_pool_cautions', () => {
    for (const poolCreatedAt of [NOW - 8 * DAY, null]) {
      const v = evaluate(facts({ launchComplete: true, top10Pct: 90, poolCreatedAt }), NOW);
      expect(v.reasons.find((r) => r.code === 'concentrated')?.severity).toBe('caution');
    }
    const listed = evaluate(facts({ coinId: 'c', top10Pct: 90 }), NOW);
    expect(codes([...listed.reasons, ...listed.notes])).not.toContain('concentrated');
  });

  test('unlisted_permanent_delegate_warns', () => {
    const v = evaluate(facts({ token2022: { ...t22, permanentDelegate: true } }), NOW);
    expect(v.level).toBe('warning');
    expect(v.reasons.find((r) => r.code === 'permanent_delegate')?.severity).toBe('warning');
  });

  test('transfer_fee_shows_percent', () => {
    const v = evaluate(facts({ coinId: 'c', token2022: { ...t22, transferFeeBps: 250 } }), NOW);
    expect(v.reasons.find((r) => r.code === 'transfer_fee')?.text).toContain('2.5%');
  });

  test('no_market_warns_unlisted', () => {
    const v = evaluate(facts({ market: 'missing', liquidityUsd: null, top10Pct: null, poolCreatedAt: null }), NOW);
    expect(v.reasons[0].code).toBe('no_market');
  });

  test('unknown_never_triggers', () => {
    const v = evaluate(
      facts({ coinId: 'c', mintAuthority: 'unknown', freezeAuthority: 'unknown', isHoneypot: 'unknown', top10Pct: null, liquidityUsd: null, poolCreatedAt: null }),
      NOW,
    );
    expect(v).toEqual({ level: 'ok', reasons: [], notes: [] });
  });

  test('max_three_reasons_warnings_first', () => {
    const v = evaluate(
      facts({ mintAuthority: 'yes', freezeAuthority: 'yes', isHoneypot: 'yes', launchComplete: false, liquidityUsd: 100, token2022: { ...t22, transferHook: true } }),
      NOW,
    );
    // Three ranked reasons, then the listing status, which is never cut.
    expect(v.reasons).toHaveLength(4);
    expect(v.reasons.slice(0, 3).every((r) => r.severity === 'warning')).toBe(true);
    expect(v.reasons[3].code).toBe('not_listed');
    expect(v.level).toBe('warning');
  });

  test('caution_level_when_no_warnings', () => {
    const v = evaluate(facts({ coinId: 'c', launchComplete: false }), NOW);
    expect(v.level).toBe('caution');
  });
});

describe('evaluate: pool lock and name-change control', () => {
  const reasonOf = (f: TokenFacts, code: string) => evaluate(f, NOW).reasons.find((r) => r.code === code);
  const anywhere = (f: TokenFacts, code: string) => { const v = evaluate(f, NOW); return codes([...v.reasons, ...v.notes]).includes(code); };

  test('unlocked_is_caution', () => expect(reasonOf(facts({ lockedLiquidityPct: 0.0009 }), 'unlocked_liquidity')?.severity).toBe('caution'));
  test('unlocked_below_one_percent_is_not_none', () => expect(reasonOf(facts({ lockedLiquidityPct: 0.9 }), 'unlocked_liquidity')?.text).toBe('Less than 1% of the money in the main pool is locked. The rest can be pulled out at any time'));
  test('unlocked_exactly_zero_is_none', () => expect(reasonOf(facts({ lockedLiquidityPct: 0 }), 'unlocked_liquidity')?.text).toBe('None of the money in the main pool is locked, so it can be pulled out at any time'));
  test('unlocked_partial_floors', () => expect(reasonOf(facts({ lockedLiquidityPct: 49.9 }), 'unlocked_liquidity')?.text).toBe('Only 49% of the money in the main pool is locked. The rest can be pulled out at any time'));
  test('locked_at_threshold_or_above_is_silent', () => { for (const p of [50, 99.997, 100]) expect(anywhere(facts({ lockedLiquidityPct: p }), 'unlocked_liquidity')).toBe(false); });
  test('not_reported_is_silent', () => expect(anywhere(facts({ lockedLiquidityPct: null }), 'unlocked_liquidity')).toBe(false));
  test('pool_under_a_day_is_silent', () => expect(anywhere(facts({ lockedLiquidityPct: 0, poolCreatedAt: NOW - 12 * 3_600_000 }), 'unlocked_liquidity')).toBe(false));
  test('pool_age_unknown_is_silent', () => expect(anywhere(facts({ lockedLiquidityPct: 0, poolCreatedAt: null }), 'unlocked_liquidity')).toBe(false));
  test('listed_unlocked_is_silent', () => expect(anywhere(facts({ coinId: 'x', lockedLiquidityPct: 0 }), 'unlocked_liquidity')).toBe(false));
  test('listing_unknown_unlocked_is_silent', () => expect(anywhere(facts({ listingKnown: false, lockedLiquidityPct: 0 }), 'unlocked_liquidity')).toBe(false));
  test('launch_phase_unlocked_is_silent', () => expect(anywhere(facts({ launchComplete: false, lockedLiquidityPct: 0 }), 'unlocked_liquidity')).toBe(false));

  test('mutable_unlisted_is_caution', () => expect(reasonOf(facts({ metadataMutable: 'yes' }), 'mutable_metadata')).toMatchObject({ severity: 'caution', text: "The creator can still change this token's name and logo" }));
  test('mutable_no_or_unknown_is_silent', () => { for (const m of ['no', 'unknown'] as const) expect(anywhere(facts({ metadataMutable: m }), 'mutable_metadata')).toBe(false); });
  test('mutable_listed_is_silent', () => expect(anywhere(facts({ coinId: 'x', metadataMutable: 'yes' }), 'mutable_metadata')).toBe(false));
  test('lookalike_stays_headline', () => {
    const v = evaluate(facts({ metadataMutable: 'yes', sameNameAs: { coinId: 'bitcoin', name: 'Bitcoin', rank: 1, mint: null } }), NOW);
    expect(v.reasons[0].code).toBe('same_name');
  });
  test('four_cautions_keep_top_three_in_rule_order', () => {
    const v = evaluate(facts({ metadataMutable: 'yes', lockedLiquidityPct: 0 }), NOW);
    expect(codes(v.reasons)).toEqual(['mutable_metadata', 'unverified_pool_size', 'unlocked_liquidity', 'not_listed']);
  });
  test('not_listed_survives_the_cut', () => {
    // An impersonator like MONERO on 2026-12-10: new pool, 100% top 10, $5.9B self-reported, 0% locked.
    const v = evaluate(facts({ top10Pct: 100, poolCreatedAt: NOW - 4 * DAY, liquidityUsd: 5.9e9, lockedLiquidityPct: 0 }), NOW);
    expect(codes(v.reasons)).toEqual(['young_concentrated', 'unverified_pool_size', 'unlocked_liquidity', 'not_listed']);
  });
  test('listed_status_not_duplicated_when_in_top_three', () => {
    expect(codes(evaluate(facts({}), NOW).reasons)).toEqual(['unverified_pool_size', 'not_listed']);
  });
});
