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
    expect(r.token2022).toEqual({ permanentDelegate: true, transferFeeBps: 0, transferHook: false, defaultFrozen: false, nonTransferable: false, metadataUpdatable: true });
  });

  test('pump_token2022_without_risky_extensions', async () => {
    serve(fixture('rpc-pump'));
    const { classifyAccount } = await load();
    const r = await classifyAccount('J653dgomGJYqB1QNYvg47DhT4P1S1eEZwJK42Pqppump');
    expect(r).toMatchObject({ kind: 'mint', mintAuthority: null, freezeAuthority: null, token2022: { permanentDelegate: false, transferFeeBps: null, transferHook: false, metadataUpdatable: false } });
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

// Metaplex metadata account bytes: key 4, update authority + mint, three u32-LE strings, fee, creators option, primary sale, is_mutable.
function metaplexBytes({ isMutable, creators }: { isMutable: boolean; creators: number }) {
  const str = (s: string) => [...new Uint8Array(new Uint32Array([s.length]).buffer), ...new TextEncoder().encode(s)];
  return Uint8Array.from([4, ...new Array(64).fill(1), ...str('Name'), ...str('SYM'), ...str('https://x'), 0, 0,
    ...(creators ? [1, creators, 0, 0, 0, ...new Array(34 * creators).fill(2)] : [0]), 0, isMutable ? 1 : 0]);
}

describe('token metadata control', () => {
  test('metaplex_mutable_without_creators', async () => {
    const { metaplexIsMutable } = await load();
    expect(metaplexIsMutable(metaplexBytes({ isMutable: true, creators: 0 }))).toBe('yes');
  });

  test('metaplex_immutable_with_creators', async () => {
    const { metaplexIsMutable } = await load();
    expect(metaplexIsMutable(metaplexBytes({ isMutable: false, creators: 2 }))).toBe('no');
  });

  test('metaplex_truncated_is_unknown', async () => {
    const { metaplexIsMutable } = await load();
    expect(metaplexIsMutable(metaplexBytes({ isMutable: true, creators: 1 }).slice(0, -1))).toBe('unknown');
    expect(metaplexIsMutable(new Uint8Array(10))).toBe('unknown');
  });

  test('read_metadata_uses_pda_and_base64', async () => {
    const data = Buffer.from(metaplexBytes({ isMutable: true, creators: 0 })).toString('base64');
    const fetchMock = serve({ jsonrpc: '2.0', result: { context: { slot: 1 }, value: { data: [data, 'base64'], owner: 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s', lamports: 1, executable: false, rentEpoch: 0, space: 100 } } });
    const { readMetadataMutable } = await load();
    expect((await readMetadataMutable('6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN')).value).toBe('yes');
    const req = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(req.params[0]).toBe('H7efTb73LpehuDBaPqZ81Gc585PDf1bCbtQnVb8JpgB8');
    expect(req.params[1].encoding).toBe('base64');
  });

  test('read_metadata_missing_account_is_unknown', async () => {
    serve({ jsonrpc: '2.0', result: { context: { slot: 1 }, value: null } });
    const { readMetadataMutable } = await load();
    expect((await readMetadataMutable('6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN')).value).toBe('unknown');
  });
});
