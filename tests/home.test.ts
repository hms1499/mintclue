import { afterEach, describe, expect, test, vi } from 'vitest';
import { serveFixtures, status } from './helpers/fixtures';

async function load() {
  vi.resetModules();
  return { home: await import('@/lib/home'), cg: await import('@/lib/coingecko') };
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('home feed', () => {
  test('counts_distinct_mints_in_the_new_pool_sample', async () => {
    serveFixtures();
    const { home, cg } = await load();
    const [a] = (await cg.newPools()).value!;
    expect(home.distinctTokens([a, { ...a, createdAt: a.createdAt! + 1000 }])).toBe(1);
    expect(home.distinctTokens([])).toBe(0);
  });

  test('repeated_name_fixture', async () => {
    serveFixtures();
    const { home, cg } = await load();
    const r = home.repeatedName((await cg.newPools()).value!);
    expect(r?.name).toBe('Unplug');
    expect(new Set(r?.tokens.map((t) => t.address)).size).toBe(4);
    expect(r!.tokens[0].createdAt!).toBeLessThan(r!.tokens[3].createdAt!);
  });

  test('unsafe_names_skipped', async () => {
    const { home } = await load();
    expect(home.isDisplaySafe('Bugz is a Cuck')).toBe(false);
    expect(home.isDisplaySafe('visit claim.xyz')).toBe(false);
    expect(home.isDisplaySafe('the scammer')).toBe(false);
    expect(home.isDisplaySafe('F4GG0T')).toBe(false);
    expect(home.isDisplaySafe('A'.repeat(40))).toBe(false);
    expect(home.isDisplaySafe('USELESS COIN')).toBe(true);
    expect(home.isDisplaySafe('Unplug')).toBe(true);
  });

  test('home_feed_busy_is_null', async () => {
    serveFixtures((p) => (p.endsWith('/trending_pools') ? status(429) : undefined));
    const { home } = await load();
    expect(await home.getHomeFeed()).toBeNull();
  });

  test('home_feed_from_fixtures', async () => {
    serveFixtures();
    const { home } = await load();
    const f = await home.getHomeFeed();
    expect(f?.trendingTotal).toBe(20);
    expect(f?.unlistedTrending).toBeGreaterThan(0);
    expect(f?.repeated?.name).toBe('Unplug');
  });
});

describe('spanText', () => {
  test('reads in the largest natural unit', async () => {
    const { spanText } = await import('@/lib/home');
    expect(spanText(0)).toBe('1 second');
    expect(spanText(4_000)).toBe('4 seconds');
    expect(spanText(12 * 60_000)).toBe('12 minutes');
    expect(spanText(3 * 3_600_000)).toBe('3 hours');
  });
});

describe('stripRows', () => {
  const row = (address: string, name = 'Token'): import('@/lib/types').PoolRow => ({ address, name, symbol: 'TKN', listed: false, reserveUsd: null, change24h: null, createdAt: null, imageUrl: null });
  test('dedupes by address, drops unsafe names, keeps trending first', async () => {
    const { stripRows } = await import('@/lib/home');
    const rows = stripRows([row('a'), row('b', 'visit claim.xyz')], [row('a'), row('c')]);
    expect(rows.map((r) => r.address)).toEqual(['a', 'c']);
    expect(stripRows([row('a'), row('b'), row('c')], [], 2)).toHaveLength(2);
  });
});
