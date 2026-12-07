import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const fixture = (name: string) => JSON.parse(readFileSync(`tests/fixtures/${name}.json`, 'utf8'));
const MINTS = {
  usdc: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  pyusd: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
};

// Serve a recorded getAccountInfo response, echoing the request id.
function serve(body: unknown) {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const id = JSON.parse(String(init.body)).id;
    return new Response(JSON.stringify({ ...(body as object), id }), { headers: { 'content-type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function load() {
  vi.stubEnv('COINGECKO_API_KEY', 'k');
  vi.stubEnv('SOLANA_RPC_URL', 'http://rpc.test');
  vi.resetModules();
  return import('@/lib/solana');
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('classifyAccount', () => {
  test('usdc_mint', async () => {
    serve(fixture('rpc-usdc'));
    const { classifyAccount } = await load();
    expect(await classifyAccount(MINTS.usdc)).toEqual({
      kind: 'mint',
      decimals: 6,
      supply: '8181753371785904',
      mintAuthority: 'BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG',
      freezeAuthority: '7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar',
      isNft: false,
      token2022: null,
    });
  });

  test('pyusd_extensions', async () => {
    serve(fixture('rpc-pyusd'));
    const { classifyAccount } = await load();
    const r = await classifyAccount(MINTS.pyusd);
    expect(r.kind).toBe('mint');
    if (r.kind !== 'mint') return;
    // Recorded: permanentDelegate set, transferHook with programId null, fee 0 bps.
    expect(r.token2022).toEqual({ permanentDelegate: true, transferFeeBps: 0, transferHook: false, defaultFrozen: false, nonTransferable: false });
  });

  test('pump_token2022_without_risky_extensions', async () => {
    serve(fixture('rpc-pump'));
    const { classifyAccount } = await load();
    const r = await classifyAccount('J653dgomGJYqB1QNYvg47DhT4P1S1eEZwJK42Pqppump');
    expect(r).toMatchObject({ kind: 'mint', mintAuthority: null, freezeAuthority: null, token2022: { permanentDelegate: false, transferFeeBps: null, transferHook: false } });
  });

  test('token_account_resolves_to_mint', async () => {
    serve(fixture('rpc-token-account'));
    const { classifyAccount } = await load();
    expect(await classifyAccount('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM')).toEqual({ kind: 'token_account', mint: MINTS.usdc });
  });

  test('system_owner_is_wallet', async () => {
    serve(fixture('rpc-wallet'));
    const { classifyAccount } = await load();
    expect(await classifyAccount('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM')).toEqual({ kind: 'wallet' });
  });

  test('missing_account_is_wallet', async () => {
    serve(fixture('rpc-missing'));
    const { classifyAccount } = await load();
    expect(await classifyAccount('11111111111111111111111111111112')).toEqual({ kind: 'wallet' });
  });

  test('nft_detected', async () => {
    const f = fixture('rpc-usdc');
    f.result.value.data.parsed.info.decimals = 0;
    f.result.value.data.parsed.info.supply = '1';
    serve(f);
    const { classifyAccount } = await load();
    expect(await classifyAccount(MINTS.usdc)).toMatchObject({ kind: 'mint', isNft: true });
  });

  test('pool_is_other', async () => {
    serve(fixture('rpc-pool'));
    const { classifyAccount } = await load();
    expect(await classifyAccount('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM')).toEqual({ kind: 'other', owner: 'LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo' });
  });

  test('cached_per_address', async () => {
    const fetchMock = serve(fixture('rpc-usdc'));
    const { classifyAccount } = await load();
    await classifyAccount(MINTS.usdc);
    await classifyAccount(MINTS.usdc);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
