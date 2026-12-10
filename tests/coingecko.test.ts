import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
let fetchMock: ReturnType<typeof vi.fn>;

async function load(plan: 'demo' | 'analyst' = 'demo') {
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  vi.stubEnv('COINGECKO_PLAN', plan);
  vi.stubEnv('SOLANA_RPC_URL', 'http://rpc');
  vi.resetModules(); // fresh cache and circuit per test
  return {
    cg: await import('@/lib/coingecko'),
    cache: await import('@/lib/cache'),
  };
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const MINT = '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN';

describe('coingecko client', () => {
  test('sends_plan_header', async () => {
    const { cg } = await load('demo');
    fetchMock.mockResolvedValue(json({ coins: [] }));
    await cg.searchCoins('trump');
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('https://api.coingecko.com/api/v3/search?query=trump');
    expect(new Headers(init.headers).get('x-cg-demo-api-key')).toBe('test-key');

    const pro = await load('analyst');
    fetchMock.mockResolvedValue(json({ coins: [] }));
    await pro.cg.searchCoins('trump');
    const [url2, init2] = fetchMock.mock.calls[1];
    expect(String(url2)).toMatch(/^https:\/\/pro-api\.coingecko\.com\/api\/v3\//);
    expect(new Headers(init2.headers).get('x-cg-pro-api-key')).toBe('test-key');
  });

  test('404_is_null', async () => {
    const { cg } = await load();
    fetchMock.mockResolvedValue(json({ errors: [{ status: '404' }] }, 404));
    const r = await cg.tokenInfo(MINT);
    expect(r.value).toBeNull();
  });

  test('404_cached_two_minutes', async () => {
    vi.useFakeTimers();
    try {
      const { cg } = await load();
      fetchMock.mockImplementation(async () => json({}, 404));
      await cg.tokenInfo(MINT);
      vi.advanceTimersByTime(119_000);
      await cg.tokenInfo(MINT);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(2_000);
      await cg.tokenInfo(MINT);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  test('429_trips_circuit', async () => {
    const { cg, cache } = await load();
    fetchMock.mockResolvedValue(json({}, 429));
    await expect(cg.searchCoins('a')).rejects.toBeInstanceOf(cache.BusyError);
    await expect(cg.searchCoins('b')).rejects.toBeInstanceOf(cache.BusyError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('server_error_throws', async () => {
    const { cg } = await load();
    fetchMock.mockResolvedValue(json({}, 500));
    await expect(cg.searchCoins('a')).rejects.toThrow('coingecko 500 /search');
  });

  test('analyst_only_blocked_on_demo', async () => {
    const { cg } = await load('demo');
    await expect(cg.walletBalances(MINT, 1)).rejects.toThrow('analyst_only');
    await expect(cg.walletPnl(MINT)).rejects.toThrow('analyst_only');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('normalizes_honeypot_boolean', async () => {
    const { cg } = await load();
    const info = (attrs: Record<string, unknown>) =>
      json({ data: { attributes: { name: 'T', symbol: 'T', coingecko_coin_id: null, gt_verified: false, ...attrs } } });
    fetchMock.mockResolvedValueOnce(
      info({ is_honeypot: true, mint_authority: 'yes', freeze_authority: null, holders: { distribution_percentage: { top_10: '32.95' } } }),
    );
    const a = (await cg.tokenInfo(MINT)).value!;
    expect(a).toMatchObject({ isHoneypot: 'yes', mintAuthority: 'yes', freezeAuthority: 'unknown', top10Pct: 32.95 });

    fetchMock.mockResolvedValueOnce(info({ is_honeypot: 'no', launchpad_details: { completed: false } }));
    const b = (await cg.tokenInfo('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')).value!;
    expect(b).toMatchObject({ isHoneypot: 'no', mintAuthority: 'unknown', top10Pct: null, launchComplete: false });
  });

  test('repeat_call_served_from_cache', async () => {
    const { cg } = await load();
    fetchMock.mockResolvedValue(json({ coins: [] }));
    await cg.searchCoins('trump');
    await cg.searchCoins('trump');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('poolLock', () => {
  const pool = (v: unknown) => json({ data: { attributes: { locked_liquidity_percentage: v } } });

  test('pool_lock_reads_percentage', async () => {
    fetchMock.mockResolvedValue(pool('99.997'));
    const { cg } = await load();
    expect((await cg.poolLock('P1')).value).toBe(99.997);
    expect(new URL(String(fetchMock.mock.calls[0][0])).pathname).toMatch(/\/onchain\/networks\/solana\/pools\/P1$/);
  });

  test('pool_lock_null_when_not_reported', async () => {
    fetchMock.mockResolvedValue(pool(null));
    const { cg } = await load();
    expect((await cg.poolLock('P1')).value).toBeNull();
  });

  test('pool_lock_null_on_404', async () => {
    fetchMock.mockResolvedValue(json({}, 404));
    const { cg } = await load();
    expect((await cg.poolLock('P1')).value).toBeNull();
  });

  test('pool_lock_clamps_and_rejects_junk', async () => {
    const { cg } = await load();
    fetchMock.mockResolvedValueOnce(pool('150')).mockResolvedValueOnce(pool('-3')).mockResolvedValueOnce(pool('abc'));
    expect((await cg.poolLock('P1')).value).toBe(100);
    expect((await cg.poolLock('P2')).value).toBe(0);
    expect((await cg.poolLock('P3')).value).toBeNull();
  });
});
