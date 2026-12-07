/**
 * Records raw CoinGecko and Solana RPC responses into tests/fixtures/ (about 25 CoinGecko calls).
 * Run once: `npx tsx scripts/capture-fixtures.ts` with COINGECKO_API_KEY, COINGECKO_PLAN and SOLANA_RPC_URL in .env.local.
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- raw API JSON, recorded as-is */
import { getAddressDecoder } from '@solana/kit';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const KEY = process.env.COINGECKO_API_KEY;
const RPC = process.env.SOLANA_RPC_URL;
if (!KEY || !RPC) throw new Error('Set COINGECKO_API_KEY and SOLANA_RPC_URL in .env.local');
const PRO = process.env.COINGECKO_PLAN === 'analyst';
const BASE = PRO ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
const HEADER = PRO ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key';
const OUT = 'tests/fixtures';
mkdirSync(OUT, { recursive: true });

const MINTS: Record<string, string> = {
  trump: '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN',
  usdc: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  wbtc: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
  pyusd: '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
};
const WALLET = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';

const save = (name: string, body: unknown) => {
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify(body, null, 1));
  console.log('saved', name);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function cg(path: string): Promise<any> {
  await sleep(PRO ? 200 : 2500); // stay under the Demo rate limit
  const res = await fetch(BASE + path, { headers: { [HEADER]: KEY!, accept: 'application/json' } });
  if (!res.ok) throw new Error(`coingecko ${res.status} ${path}`);
  return res.json();
}

async function rpc(method: string, params: unknown[]): Promise<any> {
  const res = await fetch(RPC!, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const body = await res.json();
  if (body.error) throw new Error(`rpc ${method}: ${JSON.stringify(body.error)}`);
  return body;
}
const accountInfo = (a: string) => rpc('getAccountInfo', [a, { encoding: 'jsonParsed', commitment: 'confirmed' }]);

async function main() {
  const newPools = await cg('/onchain/networks/solana/new_pools?include=base_token');
  const pumpId: string | undefined = newPools.data
    .map((p: any) => p.relationships.base_token.data.id as string)
    .find((id: string) => id.endsWith('pump'));
  if (pumpId) MINTS.pump = pumpId.replace(/^solana_/, '');
  else console.warn('no …pump token in new_pools; skipping the pump fixture');

  for (const [name, mint] of Object.entries(MINTS)) {
    save(`cg-info-${name}`, await cg(`/onchain/networks/solana/tokens/${mint}/info`));
    save(`cg-data-${name}`, await cg(`/onchain/networks/solana/tokens/${mint}?include=top_pools`));
    const acc = await accountInfo(mint);
    save(`rpc-${name}`, acc);
    const type = acc.result?.value?.data?.parsed?.type;
    if (type !== 'mint') console.error(`!! ${name} ${mint} is not a mint (type ${type}) — pick the correct address`);
  }

  const searched = new Set<string>();
  for (const q of ['trump', 'bitcoin', 'wrapped bitcoin']) {
    const s = await cg(`/search?query=${encodeURIComponent(q)}`);
    s.coins.forEach((c: any) => searched.add(c.id));
    const file = q.replace(/\s+/g, '-');
    save(`cg-search-${file}`, s);
    if (q !== 'wrapped bitcoin') save(`cg-pools-${file}`, await cg(`/onchain/search/pools?query=${encodeURIComponent(q)}&network=solana&include=base_token`));
  }
  // The full list is several MB; keep only coins the recorded searches return.
  const list = await cg('/coins/list?include_platform=true');
  save('cg-coins-list', list.filter((c: any) => searched.has(c.id)));

  const trumpData = await import(`../${OUT}/cg-data-trump.json`, { with: { type: 'json' } });
  const trumpPool = (trumpData.default.included ?? []).find((i: any) => i.type === 'pool')?.attributes.address;
  if (trumpPool) {
    save('cg-ohlcv-trump', await cg(`/onchain/networks/solana/pools/${trumpPool}/ohlcv/day?limit=31&currency=usd&token=${MINTS.trump}`));
    save('rpc-pool', await accountInfo(trumpPool));
  }
  save('cg-btc-daily', await cg('/coins/bitcoin/market_chart?vs_currency=usd&days=30&interval=daily'));
  save('cg-fx', await cg('/simple/price?ids=bitcoin&vs_currencies=usd,eur,gbp,jpy,inr,idr,vnd,php,ngn,brl,try,krw,aud,cad,sgd,myr,thb'));

  save('rpc-wallet', await accountInfo(WALLET));
  const tokenAccounts = await rpc('getTokenAccountsByOwner', [WALLET, { mint: MINTS.usdc }, { encoding: 'jsonParsed' }]);
  const ta = tokenAccounts.result.value[0]?.pubkey;
  if (ta) save('rpc-token-account', await accountInfo(ta));
  else console.error('!! wallet has no USDC token account — pick another wallet');
  // A random address: almost surely never used onchain.
  save('rpc-missing', await accountInfo(getAddressDecoder().decode(crypto.getRandomValues(new Uint8Array(32)))));
  console.log('done');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
