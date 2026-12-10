import { afterEach, describe, expect, test, vi } from 'vitest';
import { MINTS, POOL_ADDR, serveFixtures, status, TOKEN_ACCOUNT_ADDR, WALLET } from './helpers/fixtures';

const redis = { lpush: vi.fn(async () => 1), ltrim: vi.fn(async () => 'OK'), hincrby: vi.fn(async () => 1) };
vi.mock('@/lib/redis', () => ({ getRedis: () => redis }));

async function load() {
  vi.resetModules();
  return import('@/lib/resolve');
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('resolveQuery', () => {
  test('ticker_trump_choices', async () => {
    serveFixtures();
    const r = await (await load()).resolveQuery('$TRUMP');
    expect(r.type).toBe('choices');
    if (r.type !== 'choices') return;
    expect(r.listed[0]).toMatchObject({ coinId: 'official-trump', mint: MINTS.trump, listed: true, rank: 133 });
    expect(r.listed.length).toBeLessThanOrEqual(5);
    expect(r.listed.every((c) => c.coinId !== 'maga')).toBe(true); // MAGA is not on Solana
    expect(r.unlisted.map((c) => c.symbol)).toContain('TRUMP3');
    expect(r.unlisted.every((c) => !c.listed && c.coinId === null)).toBe(true);
    expect(r.unlisted.length).toBeLessThanOrEqual(10);
  });

  test('listed_choices_rank_above_unlisted', async () => {
    serveFixtures();
    const r = await (await load()).resolveQuery('bitcoin');
    expect(r).toMatchObject({ type: 'explain', code: 'non_solana_coin', detail: 'Bitcoin' });
    if (r.type !== 'explain') return;
    expect(r.solanaVersions?.every((c) => c.listed)).toBe(true);
    expect(r.solanaVersions?.map((c) => c.coinId)).toContain('wrapped-bitcoin');
  });

  test('major_coin_keeps_unlisted_solana_tokens', async () => {
    // A newcomer sent "Bitcoin" on Solana must see the unlisted tokens using the name, not a dead end.
    serveFixtures();
    const r = await (await load()).resolveQuery('bitcoin');
    expect(r).toMatchObject({ type: 'explain', code: 'non_solana_coin' });
    if (r.type !== 'explain') return;
    expect(r.unlisted?.map((c) => c.mint)).toContain('4ighq4oUKZyfWwrdhW5MSWB35JPZTnwqwDGYexsTq688');
    expect(r.unlisted?.every((c) => !c.listed && c.coinId === null)).toBe(true);
    expect(r.unlisted?.length).toBeLessThanOrEqual(10);
  });

  test('mint_to_token', async () => {
    serveFixtures();
    expect(await (await load()).resolveQuery(`https://pump.fun/coin/${MINTS.pump}?ref=${WALLET}`)).toEqual({ type: 'token', mint: MINTS.pump });
  });

  test('coingecko_link_to_token', async () => {
    serveFixtures();
    expect(await (await load()).resolveQuery('https://www.coingecko.com/en/coins/official-trump')).toEqual({ type: 'token', mint: MINTS.trump });
    expect(await (await load()).resolveQuery('https://www.coingecko.com/en/coins/bitcoin')).toMatchObject({ type: 'explain', code: 'non_solana_coin', detail: 'Bitcoin' });
  });

  test('token_account_to_token', async () => {
    serveFixtures();
    expect(await (await load()).resolveQuery(TOKEN_ACCOUNT_ADDR)).toEqual({ type: 'token', mint: MINTS.usdc });
  });

  test('wallet_route', async () => {
    serveFixtures();
    expect(await (await load()).resolveQuery(WALLET)).toEqual({ type: 'wallet', address: WALLET });
  });

  test('pool_to_base_token', async () => {
    serveFixtures((p, url) =>
      p === '/onchain/search/pools' && url.searchParams.get('query') === POOL_ADDR
        ? new Response(JSON.stringify({
            data: [{ attributes: { address: POOL_ADDR }, relationships: { base_token: { data: { id: `solana_${MINTS.trump}` } } } }],
            included: [{ id: `solana_${MINTS.trump}`, attributes: { address: MINTS.trump, name: 'OFFICIAL TRUMP', symbol: 'TRUMP', coingecko_coin_id: 'official-trump' } }],
          }))
        : undefined,
    );
    expect(await (await load()).resolveQuery(POOL_ADDR)).toEqual({ type: 'token', mint: MINTS.trump });
  });

  test('nft_explained', async () => {
    serveFixtures();
    const { readFileSync } = await import('node:fs');
    const nft = JSON.parse(readFileSync('tests/fixtures/rpc-usdc.json', 'utf8'));
    nft.result.value.data.parsed.info.decimals = 0;
    nft.result.value.data.parsed.info.supply = '1';
    const base = globalThis.fetch as unknown as (i: string, init?: RequestInit) => Promise<Response>;
    vi.stubGlobal('fetch', async (i: string, init?: RequestInit) =>
      new URL(String(i)).host === 'rpc.test' ? new Response(JSON.stringify({ ...nft, id: JSON.parse(String(init?.body)).id })) : base(i, init),
    );
    expect(await (await load()).resolveQuery(MINTS.usdc)).toMatchObject({ type: 'explain', code: 'nft' });
  });

  test('tx_explained', async () => {
    serveFixtures();
    const sig = '5UfDuX7WXY18keiz9mZ6zKkY8JyNuLDFz2QycQcr7skRkgVaNmo6tgFbsePRrX5C6crvycJ2A3UJvZSPrDLMNoYY';
    expect(await (await load()).resolveQuery(sig)).toEqual({ type: 'explain', code: 'tx_signature', detail: sig });
  });

  test('evm_explained', async () => {
    const f = serveFixtures();
    expect(await (await load()).resolveQuery('0xdac17f958d2ee523a2206206994597c13d831ec7')).toMatchObject({ type: 'explain', code: 'evm_address' });
    expect(f).not.toHaveBeenCalled();
  });

  test('busy_explained', async () => {
    serveFixtures(() => status(429));
    const r = await (await load()).resolveQuery('trump');
    expect(r).toMatchObject({ type: 'explain', code: 'busy' });
    if (r.type === 'explain') expect(r.retryAfterSec).toBeGreaterThan(0);
  });

  test('unmatched_logged', async () => {
    serveFixtures();
    const r = await (await load()).resolveQuery('  Is This Safe??  ');
    expect(r).toMatchObject({ type: 'explain', code: 'no_match' });
    expect(redis.lpush).toHaveBeenCalledTimes(1);
    const [key, entry] = redis.lpush.mock.calls[0] as unknown as [string, string];
    expect(key).toBe('tc:unmatched');
    expect(JSON.parse(entry)).toMatchObject({ q: 'is this safe??', kind: 'no_match' });
    expect(redis.ltrim).toHaveBeenCalledWith('tc:unmatched', 0, 9999);
  });

  test('unknown_link_logged_without_fetch', async () => {
    const f = serveFixtures();
    expect(await (await load()).resolveQuery('https://claim-sol-airdrop.xyz/x')).toMatchObject({ type: 'explain', code: 'unknown_link', detail: 'claim-sol-airdrop.xyz' });
    expect(f).not.toHaveBeenCalled();
    expect(redis.lpush).toHaveBeenCalledTimes(1);
  });
});

describe('store', () => {
  test('record_vote', async () => {
    vi.resetModules();
    const { recordVote } = await import('@/lib/store');
    await recordVote(MINTS.trump, true);
    expect(redis.hincrby).toHaveBeenCalledWith(`tc:votes:${MINTS.trump}`, 'yes', 1);
  });

  test('redis_errors_swallowed', async () => {
    vi.resetModules();
    redis.lpush.mockRejectedValueOnce(new Error('down'));
    const { logUnmatched } = await import('@/lib/store');
    await expect(logUnmatched('x', 'no_match')).resolves.toBeUndefined();
  });
});

describe('topListedOnSolana', () => {
  test('a ticker search points at the best-ranked listed Solana token', async () => {
    serveFixtures();
    const top = await (await load()).topListedOnSolana('trump');
    expect(top).toMatchObject({ coinId: 'official-trump', mint: MINTS.trump });
  });
});

describe('recordVote reasons', () => {
  test('a "no" with a reason counts both', async () => {
    const { recordVote } = await import('@/lib/store');
    await recordVote(MINTS.trump, false, 'confusing');
    expect(redis.hincrby).toHaveBeenCalledWith(`tc:votes:${MINTS.trump}`, 'no', 1);
    expect(redis.hincrby).toHaveBeenCalledWith(`tc:votes:${MINTS.trump}`, 'no:confusing', 1);
  });
});
