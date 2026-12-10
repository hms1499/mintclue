import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { body, fixture, MINTS, serveFixtures, status } from './helpers/fixtures';

async function load() {
  vi.resetModules(); // fresh cache and circuit
  return import('@/lib/report');
}
const codes = (rs: { code: string }[] = []) => rs.map((r) => r.code);

beforeEach(() => vi.useRealTimers());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('buildTokenReport', () => {
  test('trump_report', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.verdict?.level).toBe('ok');
    expect(r.facts).toMatchObject({ coinId: 'official-trump', symbol: 'TRUMP', mintAuthority: 'no', top10Pct: 88.0693, sameNameAs: null });
    expect(r.facts.poolCreatedAt).toBe(Date.parse('2025-01-18T06:53:58Z'));
    expect(r.vsBtc?.[7]).not.toBeNull();
    expect(r.fx?.usd).toBe(1);
    expect(r.facts.sources.info?.path).toContain('/info');
  });

  test('exact_ticker_finds_a_distinct_listed_solana_mint', async () => {
    const asOtherTrump = (name: string) => {
      const f = fixture(name);
      f.data.attributes.coingecko_coin_id = null;
      return f;
    };
    serveFixtures((p) => {
      if (p.endsWith(`${MINTS.trump}/info`)) return body(asOtherTrump('cg-info-trump'));
      if (p.endsWith(MINTS.trump)) return body(asOtherTrump('cg-data-trump'));
      if (p === '/coins/list') return body([{ id: 'official-trump', platforms: { solana: MINTS.usdc } }]);
    });
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.facts.sameNameAs).toEqual({ coinId: 'official-trump', name: 'Official Trump', rank: 133, mint: MINTS.usdc });
    expect(codes(r.verdict?.reasons)).toContain('same_name');
  });

  test('report_degrades_to_rpc_only', async () => {
    serveFixtures((p) => (p.startsWith('/onchain/networks/solana/tokens/') ? status(429) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.usdc);
    expect(r.verdict).toBeNull();
    expect(r.facts.mintAuthority).toBe('yes');
    expect(r.facts.freezeAuthority).toBe('yes');
    expect(r.coverageNote).toContain('Market data unavailable');
    expect(r.finding).toContain('can still print more and freeze tokens');
  });

  test('new_mint_no_coingecko_data', async () => {
    serveFixtures((p) => (p.startsWith('/onchain/networks/solana/tokens/') ? status(404) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.pump);
    expect(r.verdict?.level).toBe('warning');
    expect(codes(r.verdict?.reasons)).toContain('no_market');
    expect(r.finding).toBe('No pool found on CoinGecko.');
  });

  test('a_market_failure_preserves_known_warnings_without_claiming_no_pool', async () => {
    const info = fixture('cg-info-trump');
    info.data.attributes.is_honeypot = 'yes';
    serveFixtures((p) => {
      if (p.endsWith(`${MINTS.trump}/info`)) return body(info);
      if (p.endsWith(MINTS.trump)) return status(503);
    });
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.facts.market).toBe('unavailable');
    expect(r.coverageNote).toContain('Market data unavailable');
    expect(r.verdict?.level).toBe('warning');
    expect(codes(r.verdict?.reasons)).toEqual(['honeypot']);
  });

  test('a_successful_empty_pool_list_is_distinct_from_a_market_failure', async () => {
    const data = fixture('cg-data-trump');
    data.data.relationships.top_pools.data = [];
    serveFixtures((p) => (p.endsWith(MINTS.trump) ? body(data) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.facts.market).toBe('missing');
    expect(r.pool).toBeNull();
    expect(r.verdict).toBeNull();
    expect(r.coverageNote).toContain('No pool found on CoinGecko');
  });

  test('a_failed_ticker_check_blocks_ok', async () => {
    serveFixtures((p) => (p === '/search' ? status(503) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.verdict).toBeNull();
    expect(r.coverageNote).toContain('Ticker comparison unavailable');
  });

  test('rpc_authorities_take_precedence_and_keep_their_actual_check_time', async () => {
    vi.useFakeTimers();
    const info = fixture('cg-info-usdc');
    info.data.attributes.mint_authority = 'no';
    info.data.attributes.freeze_authority = 'no';
    serveFixtures((p) => (p.endsWith(`${MINTS.usdc}/info`) ? body(info) : undefined));
    const { buildTokenReport } = await load();
    const a = await buildTokenReport(MINTS.usdc);
    vi.advanceTimersByTime(90_000);
    const b = await buildTokenReport(MINTS.usdc);
    expect(b.facts).toMatchObject({ mintAuthority: 'yes', freezeAuthority: 'yes' });
    expect(b.facts.sources.rpc?.fetchedAt).toBe(a.facts.sources.rpc?.fetchedAt);
  });

  test('failed_rpc_can_show_coin_gecko_controls_but_cannot_issue_ok', async () => {
    const info = fixture('cg-info-usdc');
    info.data.attributes.freeze_authority = 'yes';
    serveFixtures((p) => (p.endsWith(`${MINTS.usdc}/info`) ? body(info) : undefined));
    const { buildTokenReport } = await load();
    const r = await buildTokenReport(MINTS.usdc, Promise.reject(new Error('RPC unavailable')));
    expect(r.verdict).toBeNull();
    expect(r.coverageNote).toContain('Creator controls unavailable');
    expect(r.facts.freezeAuthority).toBe('yes');
  });

  test('stale_market_data_blocks_ok_and_keeps_the_original_check_time', async () => {
    vi.useFakeTimers();
    let expired = false;
    serveFixtures((p) => (expired && p.endsWith(MINTS.usdc) ? status(503) : undefined));
    const { buildTokenReport } = await load();
    const a = await buildTokenReport(MINTS.usdc);
    expired = true;
    vi.advanceTimersByTime(61_000);
    const b = await buildTokenReport(MINTS.usdc);
    expect(a.verdict?.level).toBe('ok');
    expect(b.verdict).toBeNull();
    expect(b.facts.sources.data).toMatchObject({ stale: true, fetchedAt: a.facts.sources.data?.fetchedAt });
    expect(b.coverageNote).toContain('Some data is from an earlier check');
  });

  test('vsbtc_busy_is_null', async () => {
    serveFixtures((p) => (p.includes('/ohlcv/') ? status(429) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.vsBtc).toBeNull();
    expect(r.verdict).not.toBeNull();
  });

  test('fresh_pump_warning_uses_pool_reserve', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.pump);
    expect(r.facts.liquidityUsd).toBeCloseTo(1426.27, 1);
    expect(r.facts.launchComplete).toBe(false);
    expect(r.verdict?.level).toBe('warning');
    expect(codes(r.verdict?.reasons)).toEqual(expect.arrayContaining(['hard_to_sell']));
  });

  test.each([[null, undefined], ['0', 'hard_to_sell']] as const)('uses the reference reserve when it is %s', async (reserve, reason) => {
    const data = fixture('cg-data-trump');
    const ref = data.data.relationships.top_pools.data[0].id;
    const pool = data.included.find((p: { id: string }) => p.id === ref);
    const usedAddress = pool.attributes.address;
    pool.attributes.reserve_in_usd = reserve;
    data.included.reverse();
    // A requested entry for another pair must be skipped even if the pool is included.
    const unrelated = { ...pool, id: 'other', relationships: {} };
    data.data.relationships.top_pools.data.unshift({ id: 'missing', type: 'pool' }, { id: unrelated.id, type: 'pool' });
    data.included.unshift(unrelated);
    const fetchMock = serveFixtures((p) => (p.endsWith(MINTS.trump) ? body(data) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.pool?.address).toBe(usedAddress);
    expect(r.facts.liquidityUsd).toBe(reserve === null ? null : 0);
    expect(r.verdict?.reasons[0]?.code).toBe(reason);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes(`/pools/${usedAddress}/ohlcv/`))).toBe(true);
  });

  test('required_cases_from_fixtures', async () => {
    serveFixtures();
    const { buildTokenReport } = await load();
    expect((await buildTokenReport(MINTS.usdc)).verdict?.level).toBe('ok');
    expect((await buildTokenReport(MINTS.wbtc)).verdict?.level).not.toBe('warning');
    const pyusd = await buildTokenReport(MINTS.pyusd);
    expect(pyusd.verdict?.level).not.toBe('warning');
    expect(codes(pyusd.verdict?.notes)).toContain('permanent_delegate');
    expect(pyusd.facts.mintAuthority).toBe('yes');
  });
});

describe('profile and series', () => {
  test('profile_from_trump_info', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.profile?.imageUrl).toMatch(/^https:\/\/coin-images\.coingecko\.com/);
    expect(r.profile?.holdersCount).toBe(694148);
    expect(r.profile?.distribution).toEqual({ top10: 88.0693, next10: 2.7467, next20: 2.779, rest: 6.405 });
    expect(r.profile?.website).toBe('https://gettrumpmemes.com/');
    expect(r.profile?.twitter).toBe('realDonaldTrump');
    expect(r.profile?.description).toMatch(/^TRUMP is a politics-themed/);
    expect(r.profile?.description?.length).toBeLessThanOrEqual(160);
  });

  test('profile_handles_missing_fields', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.pump);
    expect(r.profile?.distribution).toBeNull();
    expect(r.profile?.holdersCount).toBeNull();
  });

  test('price_change_24h', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.profile?.priceChange24h).toBeCloseTo(-1.36, 2);
  });

  test('report_has_profile_and_series', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.series?.token[0]).toBe(100);
    expect(r.series?.btc[0]).toBe(100);
    expect(r.series?.token.length).toBe(r.series?.btc.length);
    expect(r.series?.days).toBeLessThanOrEqual(30);
  });
});

describe('reference pool trading activity', () => {
  test('reads pool activity from the existing token response with the same verdict', async () => {
    const data = fixture('cg-data-trump');
    const id = data.data.relationships.top_pools.data[0].id;
    const pool = data.included.find((p: { id: string }) => p.id === id);
    data.data.attributes.last_trade_timestamp = '1796659100';
    pool.attributes.last_trade_timestamp = '1796659200';
    const fetchMock = serveFixtures((p) => (p.endsWith(MINTS.trump) ? body(data) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.pool).toMatchObject({ address: pool.attributes.address, name: 'TRUMP / USDC', volumeUsd24h: 1916573.60333032, sells24h: 3167, lastTradeAt: 1796659200000 });
    expect(r.verdict?.level).toBe('ok');
    const requests = fetchMock.mock.calls.map(([url]) => new URL(String(url)));
    const tokenRequest = requests.find((url) => url.pathname.endsWith(`/tokens/${MINTS.trump}`));
    expect(tokenRequest?.search).toBe('?include=top_pools&include_inactive_source=true');
    expect(requests.map((url) => url.pathname).sort()).toEqual([
      '/',
      '/api/v3/coins/bitcoin/market_chart',
      `/api/v3/onchain/networks/solana/pools/${pool.attributes.address}/ohlcv/day`,
      `/api/v3/onchain/networks/solana/pools/${pool.attributes.address}`,
      `/api/v3/onchain/networks/solana/tokens/${MINTS.trump}`,
      `/api/v3/onchain/networks/solana/tokens/${MINTS.trump}/info`,
      '/api/v3/search',
      '/api/v3/simple/price',
    ].sort());
  });

  test.each([
    { volume: '0', sells: 0, expected: { volumeUsd24h: 0, sells24h: 0 } },
    { volume: ' ', sells: undefined, expected: { volumeUsd24h: null, sells24h: null } },
  ])('distinguishes reported zero from missing activity', async ({ volume, sells, expected }) => {
    const data = fixture('cg-data-trump');
    const id = data.data.relationships.top_pools.data[0].id;
    const pool = data.included.find((p: { id: string }) => p.id === id);
    pool.attributes.volume_usd.h24 = volume;
    pool.attributes.transactions.h24.sells = sells;
    data.data.attributes.last_trade_timestamp = '1796659200';
    serveFixtures((p) => (p.endsWith(MINTS.trump) ? body(data) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.pool).toMatchObject({ ...expected, lastTradeAt: null });
    expect(r.verdict?.level).toBe('ok');
  });

  test('keeps pool volume when the requested mint is the quote asset', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.usdc);
    expect(r.pool).toMatchObject({ name: 'ACR / USDC', volumeUsd24h: 3141496.40189502, sells24h: null });
  });
});

describe('pool lock and name-change control', () => {
  const TRUMP_POOL = '3C5YE97HADPDxZehYq9Cis8AXr9aNyrUsczKzE1nDbW9';
  const unlisted = (name: string) => {
    const f = fixture(name);
    f.data.attributes.coingecko_coin_id = null;
    return f;
  };
  // TRUMP as an unlisted token; `pool` answers the reference-pool lookup.
  const unlistedTrump = (pool?: Response) => (p: string) => {
    if (p.endsWith(`${MINTS.trump}/info`)) return body(unlisted('cg-info-trump'));
    if (p.endsWith(MINTS.trump)) return body(unlisted('cg-data-trump'));
    if (pool && p.endsWith(`/pools/${TRUMP_POOL}`)) return pool;
  };
  const lockedBody = (v: unknown) => body({ data: { attributes: { locked_liquidity_percentage: v } } });
  const base64Calls = (m: ReturnType<typeof serveFixtures>) =>
    m.mock.calls.filter(([url, init]) => String(url).startsWith('http://rpc.test') && JSON.parse(String(init?.body)).params?.[1]?.encoding === 'base64').length;
  const poolPaths = (m: ReturnType<typeof serveFixtures>) => m.mock.calls.map(([url]) => new URL(String(url)).pathname).filter((p) => /\/pools\/[^/]+$/.test(p));

  test('unlisted_unlocked_pool_is_caution', async () => {
    // Spread holders so `concentrated` doesn't push the new reason out of the top three.
    const info = unlisted('cg-info-trump');
    info.data.attributes.holders.distribution_percentage.top_10 = '20';
    serveFixtures((p) => (p.endsWith(`${MINTS.trump}/info`) ? body(info) : unlistedTrump(lockedBody('0'))(p)));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.poolLock).toBe('checked');
    expect(codes(r.verdict?.reasons)).toContain('unlocked_liquidity');
    expect(r.facts.sources.pool?.path).toMatch(new RegExp(`/pools/${TRUMP_POOL}$`));
  });

  test('lock_age_judged_at_report_time', async () => {
    // The stat must agree with the rule: both judge pool age at report time, not at the oldest cached fetch.
    const data = unlisted('cg-data-trump');
    const id = data.data.relationships.top_pools.data[0].id;
    const ref = data.included.find((p: { id: string }) => p.id === id);
    ref.attributes.pool_created_at = new Date(Date.now() - 12 * 3_600_000).toISOString();
    serveFixtures((p) => (p.endsWith(MINTS.trump) ? body(data) : unlistedTrump(lockedBody('0'))(p)));
    const young = await (await load()).buildTokenReport(MINTS.trump);
    expect(young.lockTooNew).toBe(true);
    ref.attributes.pool_created_at = new Date(Date.now() - 30 * 3_600_000).toISOString();
    const old = await (await load()).buildTokenReport(MINTS.trump);
    expect(old.lockTooNew).toBe(false);
  });

  test('not_reported_lock_reads_missing', async () => {
    serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.poolLock).toBe('missing');
    expect(r.facts.lockedLiquidityPct).toBeNull();
  });

  test('lock_failure_unlisted_adds_note', async () => {
    serveFixtures(unlistedTrump(status(500)));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.poolLock).toBe('unavailable');
    expect(r.coverageNote).toContain('Pool lock status unavailable');
    expect(r.verdict).not.toBeNull();
  });

  test('lock_failure_listed_has_no_note', async () => {
    serveFixtures((p) => (p.endsWith(`/pools/${TRUMP_POOL}`) ? status(500) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.poolLock).toBe('unavailable');
    expect(r.coverageNote).not.toContain('Pool lock');
  });

  test('launch_phase_skips_pool_lock', async () => {
    const fetchMock = serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.pump);
    expect(r.facts.launchComplete).toBe(false);
    expect(r.poolLock).toBeNull();
    expect(poolPaths(fetchMock)).toEqual([]);
  });

  test('pump_token2022_metadata_from_extension', async () => {
    const fetchMock = serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.pump);
    expect(r.facts.metadataMutable).toBe('no');
    expect(base64Calls(fetchMock)).toBe(0);
  });

  test('listed_token_skips_metaplex', async () => {
    const fetchMock = serveFixtures();
    const r = await (await load()).buildTokenReport(MINTS.usdc);
    expect(base64Calls(fetchMock)).toBe(0);
    expect(r.facts.metadataMutable).toBe('unknown');
  });

  test('unlisted_classic_token_reads_metaplex', async () => {
    const fetchMock = serveFixtures(unlistedTrump());
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(base64Calls(fetchMock)).toBe(1);
    expect(r.facts.metadataMutable).toBe('unknown');
    expect(r.coverageNote).not.toContain('Name-change');
  });
});
