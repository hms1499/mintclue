import { existsSync, readFileSync } from 'node:fs';
import { vi } from 'vitest';

export const MINTS = {
  trump: '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN',
  usdc: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  wbtc: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
  pyusd: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
  pump: 'J653dgomGJYqB1QNYvg47DhT4P1S1eEZwJK42Pqppump',
} as const;
export const WALLET = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';
export const TOKEN_ACCOUNT_ADDR = 'TokenAccount1111111111111111111111111111111';
export const POOL_ADDR = 'Pair111111111111111111111111111111111111111';

export const fixture = (name: string) => JSON.parse(readFileSync(`tests/fixtures/${name}.json`, 'utf8'));
const nameOf = (mint: string) => Object.entries(MINTS).find(([, m]) => m === mint)?.[0];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** A route override: return a Response, or undefined to fall through to the fixtures. */
export type Override = (path: string, url: URL) => Response | undefined;

function coingecko(url: URL): Response {
  const p = url.pathname.replace(/^\/api\/v3/, '');
  let m: RegExpMatchArray | null;
  if ((m = p.match(/^\/onchain\/networks\/solana\/tokens\/([^/]+)\/info$/))) return nameOf(m[1]) ? json(fixture(`cg-info-${nameOf(m[1])}`)) : json({}, 404);
  if ((m = p.match(/^\/onchain\/networks\/solana\/tokens\/([^/]+)$/))) return nameOf(m[1]) ? json(fixture(`cg-data-${nameOf(m[1])}`)) : json({}, 404);
  if (/\/pools\/[^/]+\/ohlcv\/day$/.test(p)) return json(fixture('cg-ohlcv-trump'));
  if (/^\/onchain\/networks\/solana\/pools\/[^/]+$/.test(p)) return json(fixture('cg-pool-trump'));
  if (p === '/coins/bitcoin/market_chart') return json(fixture('cg-btc-daily'));
  if (p === '/simple/price') return json(fixture('cg-fx'));
  if (p === '/coins/list') return json(fixture('cg-coins-list'));
  if (p === '/onchain/networks/solana/trending_pools') return json(fixture('cg-trending-pools'));
  if (p === '/onchain/networks/solana/new_pools') return json(fixture('cg-new-pools'));
  if (/^\/onchain\/wallets\/[^/]+\/balances$/.test(p)) return url.searchParams.get('page') === '1' ? json(fixture('cg-wallet-balances')) : json({ data: { attributes: { balances: [] } } });
  if (/^\/onchain\/wallets\/[^/]+\/pnl$/.test(p)) return json(fixture('cg-wallet-pnl'));
  const q = (url.searchParams.get('query') ?? '').toLowerCase().replace(/\s+/g, '-');
  if (p === '/search') return existsSync(`tests/fixtures/cg-search-${q}.json`) ? json(fixture(`cg-search-${q}`)) : json({ coins: [] });
  if (p === '/onchain/search/pools') return existsSync(`tests/fixtures/cg-pools-${q}.json`) ? json(fixture(`cg-pools-${q}`)) : json({ data: [] });
  throw new Error(`no fixture for ${url}`);
}

function rpc(address: string): unknown {
  const n = nameOf(address);
  if (n) return fixture(`rpc-${n}`);
  if (address === WALLET) return fixture('rpc-wallet');
  if (address === TOKEN_ACCOUNT_ADDR) return fixture('rpc-token-account');
  if (address === POOL_ADDR) return fixture('rpc-pool');
  return fixture('rpc-missing');
}

/** Stubs env and global fetch: CoinGecko and RPC requests are answered from tests/fixtures. */
export function serveFixtures(...overrides: Override[]) {
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  vi.stubEnv('COINGECKO_PLAN', 'analyst');
  vi.stubEnv('SOLANA_RPC_URL', 'http://rpc.test');
  const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.host === 'rpc.test') {
      const req = JSON.parse(String(init?.body));
      return json({ ...(rpc(req.params[0]) as object), id: req.id });
    }
    for (const o of overrides) {
      const r = o(url.pathname.replace(/^\/api\/v3/, ''), url);
      if (r) return r;
    }
    return coingecko(url);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export const status = (code: number) => json({}, code);
export const body = (b: unknown) => json(b);
