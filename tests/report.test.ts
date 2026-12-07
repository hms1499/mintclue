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
    expect(r.partial).toBe(false);
    expect(r.verdict?.level).not.toBe('warning');
    expect(r.facts).toMatchObject({ coinId: 'official-trump', symbol: 'TRUMP', mintAuthority: 'no', top10Pct: 88.0693, sameNameAs: null });
    expect(r.facts.poolCreatedAt).toBe(Date.parse('2025-01-18T06:53:58Z'));
    expect(r.vsBtc?.[7]).not.toBeNull();
    expect(r.fx?.usd).toBe(1);
    expect(r.facts.sources.info?.path).toContain('/info');
  });

  test('maga_flagged', async () => {
    const asMaga = (name: string) => {
      const f = fixture(name);
      f.data.attributes.coingecko_coin_id = 'maga';
      return f;
    };
    serveFixtures((p) => (p.endsWith(`${MINTS.trump}/info`) ? body(asMaga('cg-info-trump')) : p.endsWith(MINTS.trump) ? body(asMaga('cg-data-trump')) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.trump);
    expect(r.facts.sameNameAs).toEqual({ coinId: 'official-trump', name: 'Official Trump', rank: 133, mint: MINTS.trump });
    expect(codes(r.verdict?.notes)).toContain('same_name');
  });

  test('report_degrades_to_rpc_only', async () => {
    serveFixtures((p) => (p.startsWith('/onchain/networks/solana/tokens/') ? status(429) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.usdc);
    expect(r.partial).toBe(true);
    expect(r.verdict).toBeNull();
    expect(r.facts.mintAuthority).toBe('yes');
    expect(r.facts.freezeAuthority).toBe('yes');
  });

  test('new_mint_no_coingecko_data', async () => {
    serveFixtures((p) => (p.startsWith('/onchain/networks/solana/tokens/') ? status(404) : undefined));
    const r = await (await load()).buildTokenReport(MINTS.pump);
    expect(r.partial).toBe(false);
    expect(r.verdict?.level).toBe('warning');
    expect(codes(r.verdict?.reasons)).toContain('no_market');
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

  test('required_cases_from_fixtures', async () => {
    serveFixtures();
    const { buildTokenReport } = await load();
    expect((await buildTokenReport(MINTS.usdc)).verdict?.level).toBe('ok');
    expect((await buildTokenReport(MINTS.wbtc)).verdict?.level).not.toBe('warning');
    const pyusd = await buildTokenReport(MINTS.pyusd);
    expect(pyusd.verdict?.level).not.toBe('warning');
    expect(codes(pyusd.verdict?.notes)).toContain('permanent_delegate');
    expect(pyusd.facts.mintAuthority).toBe('yes'); // Token Info null → RPC fallback
  });
});
