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
  test('trending_rows_from_fixture', async () => {
    serveFixtures();
    const { home, cg } = await load();
    const rows = home.trendingRows((await cg.trendingPools()).value!);
    expect(rows).toHaveLength(5);
    expect(rows[0]).toMatchObject({ name: 'Blip', symbol: 'Blip', listed: false });
    expect(rows[0].change24h).toBeCloseTo(678.357, 3);
    expect(rows.find((r) => r.symbol === 'QI')?.listed).toBe(true);
  });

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
    expect(f?.trending).toHaveLength(5);
    expect(f?.trendingTotal).toBe(20);
    expect(f?.unlistedTrending).toBeGreaterThan(0);
    expect(f?.repeated?.name).toBe('Unplug');
  });
});
