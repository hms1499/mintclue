import { afterEach, describe, expect, test, vi } from 'vitest';
import { WALLET_PLAN_NOTICE } from '@/lib/wallet';
import { body, serveFixtures, WALLET } from './helpers/fixtures';

async function load() {
  vi.resetModules();
  return import('@/lib/wallet');
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

type B = Record<string, unknown>;
const bal = (o: B): B => ({ network: 'solana', address: `Mint${Math.random().toString(36).slice(2, 10)}`, token_type: 'spl', name: 'Token', symbol: 'TKN', coingecko_coin_id: null, price_usd: '1', value_usd: '100', total_reserve_in_usd: '50000', ...o });
const wallet = (balances: B[]) => (p: string) =>
  p.endsWith('/balances') ? body({ data: { attributes: { total_value_usd: '1000', balances } } }) : undefined;
const report = async () => {
  const r = await (await load()).buildWalletReport(WALLET);
  if ('unavailable' in r) throw new Error('unavailable');
  return r;
};

describe('buildWalletReport', () => {
  test('demo_unavailable', async () => {
    const f = serveFixtures();
    vi.stubEnv('COINGECKO_PLAN', 'demo');
    expect(await (await load()).buildWalletReport(WALLET)).toEqual({ unavailable: true });
    expect(f).not.toHaveBeenCalled();
    expect(WALLET_PLAN_NOTICE).toEqual({
      title: 'Wallet scan is not available on this data plan.',
      body: 'Paste a token address to check one token.',
    });
  });

  test('recorded_wallet', async () => {
    serveFixtures();
    const r = await report();
    expect(r.listedValueUsd + r.unlistedValueUsd).toBeGreaterThan(0);
    expect(r.listedValueUsd).toBeCloseTo(r.holdings.filter((h) => h.listed).reduce((t, h) => t + (h.valueUsd ?? 0), 0), 2);
    expect(r.holdings.length).toBe(100);
    expect(r.holdings[0]).toMatchObject({ symbol: 'SOL', listed: true, spam: false });
    expect(r.holdings[0]).not.toHaveProperty('verdict');
  });

  test('pnl_unsupported_hidden', async () => {
    serveFixtures(); // recorded PnL: networks [] and no token stats for Solana
    const r = await report();
    expect(r.pnlSupported).toBe(false);
    expect(r.holdings.every((h) => h.realizedPnlUsd === null && h.unrealizedPnlUsd === null)).toBe(true);
  });

  test('unlisted_token_named_like_a_listed_coin_is_a_lookalike', async () => {
    const top = (p: string) => (p === '/coins/markets' ? body([{ id: 'ethereum', name: 'Ethereum', symbol: 'eth' }]) : undefined);
    serveFixtures(wallet([bal({ name: 'Ethereum', symbol: 'ETH' }), bal({ name: 'Horse', symbol: 'HRS' }), bal({ name: 'Moon Cat Zebra 42', symbol: 'MCZ' })]), top);
    const r = await report();
    expect(r.holdings.find((h) => h.name === 'Ethereum')?.lookalike).toBe(true);
    expect(r.holdings.find((h) => h.name === 'Horse')?.lookalike).toBe(false);
    expect(r.holdings.find((h) => h.symbol === 'MCZ')?.lookalike).toBe(false);
    expect(r.listedValueUsd).toBe(0);
    expect(r.unlistedValueUsd).toBe(300);
  });

  test('spam_flagged_by_name', async () => {
    serveFixtures(wallet([bal({ name: 'Visit claim-sol.xyz', symbol: 'CLAIM' })]));
    expect((await report()).holdings[0].spam).toBe(true);
  });

  test('lookalike_letters_are_spam', async () => {
    serveFixtures(); // recorded: "Τether USD" / "ՍSDΤ" with Greek and Armenian letters, valued at ~$2,894
    const r = await report();
    const fake = r.holdings.find((h) => h.name === 'Τether USD');
    expect(fake?.spam).toBe(true);
    expect(r.holdings.find((h) => h.symbol === 'PEPECRACK')?.spam).toBe(false);
  });

  test('zero_value_unlisted_is_spam', async () => {
    serveFixtures(wallet([bal({ value_usd: '0' }), bal({ value_usd: null })]));
    expect((await report()).holdings.map((h) => h.spam)).toEqual([true, true]);
  });

  test('listed_zero_value_not_spam', async () => {
    serveFixtures(wallet([bal({ coingecko_coin_id: 'usd-coin', value_usd: '0' })]));
    expect((await report()).holdings[0].spam).toBe(false);
  });

  test('spam_last_others_by_value', async () => {
    serveFixtures(wallet([bal({ name: 'A', value_usd: '5' }), bal({ name: 'airdrop reward', value_usd: '900' }), bal({ name: 'B', value_usd: '50' })]));
    expect((await report()).holdings.map((h) => h.name)).toEqual(['B', 'A', 'airdrop reward']);
  });

  test('empty_wallet', async () => {
    serveFixtures(wallet([]));
    const r = await report();
    expect(r.holdings).toEqual([]);
  });
});
