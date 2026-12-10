import 'server-only';
import { BusyError, circuit, getOrFetch, type Cached } from '@/lib/cache';
import { getConfig } from '@/lib/config';
import type { CoinListEntry, PoolRow, PoolSearchHit, PoolSummary, SearchCoin, TokenData, TokenInfo, Tri } from '@/lib/types';

const NOT_FOUND_TTL = 120;
const NET = '/onchain/networks/solana';
export const CURRENCIES = 'usd,eur,gbp,jpy,inr,idr,vnd,php,ngn,brl,try,krw,aud,cad,sgd,myr,thb';
const WALLET_PER_PAGE = '100'; // documented max for wallet token balances

/** Cached GET; 404 → null. Cache key is path + sorted query, never the API key. */
export async function cgGet<T>(path: string, query: Record<string, string>, ttlSec: number): Promise<Cached<T | null>> {
  const qs = new URLSearchParams(Object.entries(query).sort(([a], [b]) => a.localeCompare(b))).toString();
  const key = `cg:${path}?${qs}`;
  return getOrFetch<T | null>(key, (v) => (v === null ? NOT_FOUND_TTL : ttlSec), async () => {
    circuit.check();
    const cfg = getConfig();
    const res = await fetch(`${cfg.cgBaseUrl}${path}${qs ? `?${qs}` : ''}`, {
      headers: { [cfg.cgKeyHeader]: cfg.cgKey, accept: 'application/json' },
    });
    if (res.status === 404) return null;
    if (res.status === 429) {
      circuit.trip();
      throw new BusyError(30);
    }
    if (!res.ok) throw new Error(`coingecko ${res.status} ${path}`);
    return (await res.json()) as T;
  });
}

const map = <A, B>(c: Cached<A | null>, f: (a: A) => B): Cached<B | null> => ({ ...c, value: c.value === null ? null : f(c.value) });

export const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

export const tri = (v: unknown): Tri => (v === true || v === 'yes' ? 'yes' : v === false || v === 'no' ? 'no' : 'unknown');

type Attrs = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export function tokenInfo(mint: string): Promise<Cached<TokenInfo | null>> {
  return cgGet<{ data: { attributes: Attrs } }>(`${NET}/tokens/${mint}/info`, {}, 900).then((c) =>
    map(c, ({ data: { attributes: a } }) => ({
      name: a.name ?? '',
      symbol: a.symbol ?? '',
      coinId: a.coingecko_coin_id ?? null,
      gtVerified: a.gt_verified === true,
      mintAuthority: tri(a.mint_authority),
      freezeAuthority: tri(a.freeze_authority),
      isHoneypot: tri(a.is_honeypot),
      top10Pct: num(a.holders?.distribution_percentage?.top_10),
      launchComplete: typeof a.launchpad_details?.completed === 'boolean' ? a.launchpad_details.completed : null,
      imageUrl: safeImage(a.image_url),
      description: firstSentence(a.description),
      website: Array.isArray(a.websites) ? website(a.websites[0]) : null,
      twitter: typeof a.twitter_handle === 'string' && a.twitter_handle ? a.twitter_handle.replace(/^@/, '') : null,
      holdersCount: num(a.holders?.count),
      distribution: distribution(a.holders?.distribution_percentage),
    })),
  );
}

/** An https image URL from CoinGecko, or null for missing placeholders and anything else. */
export function safeImage(v: unknown): string | null {
  return typeof v === 'string' && v.startsWith('https://') && !v.includes('missing') ? v : null;
}

function website(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const url = URL.parse(value);
  return url && (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : null;
}

function firstSentence(text: unknown): string | null {
  if (typeof text !== 'string' || !text.trim()) return null;
  const s = text.trim().split(/(?<=\.)\s/)[0];
  return s.length <= 160 ? s : `${s.slice(0, 157).trimEnd()}…`;
}

function distribution(d: Attrs | null | undefined) {
  const top10 = num(d?.top_10);
  return top10 === null ? null : { top10, next10: num(d?.['11_20']), next20: num(d?.['21_40']), rest: num(d?.rest) };
}

type IncludedPool = { id: string; type: string; attributes: Attrs; relationships?: Attrs };

function referencePool(mint: string, refs: { id: string }[], included: IncludedPool[]): PoolSummary | null {
  const tokenId = `solana_${mint}`;
  for (const ref of refs) {
    const pool = included.find((item) => item.id === ref.id && item.type === 'pool');
    if (!pool) continue;
    const { attributes: a, relationships: r } = pool;
    const baseId = r?.base_token?.data?.id;
    const quoteId = r?.quote_token?.data?.id;
    if (baseId !== tokenId && quoteId !== tokenId) continue;
    if (!a.address) continue;
    const createdAt = Date.parse(a.pool_created_at);
    const rawVolume = a.volume_usd?.h24;
    const volume = typeof rawVolume === 'number' || (typeof rawVolume === 'string' && rawVolume.trim()) ? num(rawVolume) : null;
    // GeckoTerminal labels sells from the pool's base-token perspective.
    const sells = baseId === tokenId && quoteId && quoteId !== tokenId ? a.transactions?.h24?.sells : undefined;
    const rawTradeTime = a.last_trade_timestamp;
    const tradeSeconds = typeof rawTradeTime === 'string' || typeof rawTradeTime === 'number' ? num(rawTradeTime) : null;
    const lastTradeAt = tradeSeconds !== null && tradeSeconds > 0 && Number.isInteger(tradeSeconds)
      ? new Date(tradeSeconds * 1000).getTime()
      : NaN;
    return {
      address: a.address,
      name: a.name ?? a.pool_name ?? '',
      createdAt: Number.isFinite(createdAt) ? createdAt : null,
      reserveUsd: num(a.reserve_in_usd),
      priceChange24h: num(a.price_change_percentage?.h24),
      volumeUsd24h: volume !== null && volume >= 0 ? volume : null,
      sells24h: Number.isSafeInteger(sells) && sells >= 0 ? sells : null,
      lastTradeAt: Number.isFinite(lastTradeAt) ? lastTradeAt : null,
    };
  }
  return null;
}

/** Share of a pool's liquidity that is locked or burned, 0–100. CoinGecko updates it daily; null when not reported. */
export function poolLock(address: string): Promise<Cached<number | null>> {
  return cgGet<{ data: { attributes: Attrs } }>(`${NET}/pools/${address}`, {}, 21_600).then((c) => {
    const pct = c.value === null ? null : num(c.value.data?.attributes?.locked_liquidity_percentage);
    return { ...c, value: pct === null ? null : Math.min(100, Math.max(0, pct)) };
  });
}

export function tokenData(mint: string): Promise<Cached<TokenData | null>> {
  return cgGet<{ data: { attributes: Attrs; relationships?: Attrs }; included?: IncludedPool[] }>(
    `${NET}/tokens/${mint}`,
    { include: 'top_pools', include_inactive_source: 'true' },
    60,
  ).then((c) =>
    map(c, ({ data: { attributes: a, relationships }, included = [] }) => {
      const refs = relationships?.top_pools?.data;
      const pool = Array.isArray(refs) ? referencePool(mint, refs, included) : null;
      return {
        name: a.name ?? '',
        symbol: a.symbol ?? '',
        coinId: a.coingecko_coin_id ?? null,
        priceUsd: num(a.price_usd),
        launchComplete: typeof a.launchpad_details?.completed === 'boolean' ? a.launchpad_details.completed : null,
        pool,
        market: pool ? 'checked' : Array.isArray(refs) && refs.length === 0 ? 'missing' : 'unavailable',
      };
    }),
  );
}

export type Candle = [number, number, number, number, number, number];

export function poolOhlcvDay(pool: string, mint: string): Promise<Cached<Candle[] | null>> {
  return cgGet<{ data: { attributes: { ohlcv_list: Candle[] } } }>(
    `${NET}/pools/${pool}/ohlcv/day`,
    { limit: '31', currency: 'usd', token: mint },
    3600,
  ).then((c) => map(c, (r) => r.data.attributes.ohlcv_list));
}

export function btcDailyUsd(): Promise<Cached<[number, number][] | null>> {
  return cgGet<{ prices: [number, number][] }>('/coins/bitcoin/market_chart', { vs_currency: 'usd', days: '30', interval: 'daily' }, 3600).then(
    (c) => map(c, (r) => r.prices),
  );
}

export function fxRates(): Promise<Cached<Record<string, number> | null>> {
  return cgGet<{ bitcoin: Record<string, number> }>('/simple/price', { ids: 'bitcoin', vs_currencies: CURRENCIES }, 300).then((c) =>
    map(c, (r) => r.bitcoin),
  );
}

export function coinsList(): Promise<Cached<CoinListEntry[] | null>> {
  return cgGet<CoinListEntry[]>('/coins/list', { include_platform: 'true' }, 86400);
}

/** The 250 largest coins by market cap: the names a wallet lookalike is worth flagging against. */
export function topCoins(): Promise<Cached<{ id: string; name: string; symbol: string; image?: string }[] | null>> {
  return cgGet<{ id: string; name: string; symbol: string; image?: string }[]>('/coins/markets', { vs_currency: 'usd', order: 'market_cap_desc', per_page: '250', page: '1' }, 3600);
}

export function searchCoins(q: string): Promise<Cached<SearchCoin[] | null>> {
  return cgGet<{ coins: SearchCoin[] }>('/search', { query: q }, 300).then((c) => map(c, (r) => r.coins ?? []));
}

export function searchPools(q: string): Promise<Cached<PoolSearchHit[] | null>> {
  return cgGet<{ data: { attributes: Attrs; relationships: Attrs }[]; included?: { id: string; attributes: Attrs }[] }>(
    '/onchain/search/pools',
    { query: q, network: 'solana', include: 'base_token' },
    300,
  ).then((c) =>
    map(c, ({ data = [], included = [] }) =>
      data.map((p) => {
        const t = included.find((i) => i.id === p.relationships?.base_token?.data?.id);
        return {
          pool: p.attributes.address,
          base: t ? { address: t.attributes.address, name: t.attributes.name, symbol: t.attributes.symbol, coinId: t.attributes.coingecko_coin_id ?? null, imageUrl: safeImage(t.attributes.image_url) } : null,
        };
      }),
    ),
  );
}

type PoolList = { data?: { attributes: Attrs; relationships: Attrs }[]; included?: { id: string; attributes: Attrs }[] };

function poolRows({ data = [], included = [] }: PoolList): PoolRow[] {
  return data.flatMap((p) => {
    const t = included.find((i) => i.id === p.relationships?.base_token?.data?.id)?.attributes;
    if (!t?.address) return [];
    return [{
      address: t.address,
      name: t.name ?? '',
      symbol: t.symbol ?? '',
      listed: !!t.coingecko_coin_id,
      reserveUsd: num(p.attributes.reserve_in_usd),
      change24h: num(p.attributes.price_change_percentage?.h24),
      createdAt: p.attributes.pool_created_at ? Date.parse(p.attributes.pool_created_at) : null,
      imageUrl: t.coingecko_coin_id ? safeImage(t.image_url) : null,
    }];
  });
}

export function trendingPools(): Promise<Cached<PoolRow[] | null>> {
  return cgGet<PoolList>(`${NET}/trending_pools`, { include: 'base_token', duration: '24h' }, 300).then((c) => map(c, poolRows));
}

export function newPools(): Promise<Cached<PoolRow[] | null>> {
  return cgGet<PoolList>(`${NET}/new_pools`, { include: 'base_token' }, 300).then((c) => map(c, poolRows));
}

function analystOnly() {
  if (getConfig().cgPlan !== 'analyst') throw new Error('analyst_only');
}

export async function walletBalances(addr: string, page: number) {
  analystOnly();
  return cgGet<{ data: { attributes: Attrs } }>(`/onchain/wallets/${addr}/balances`, { networks: 'solana', per_page: WALLET_PER_PAGE, page: String(page) }, 300);
}

export async function walletPnl(addr: string) {
  analystOnly();
  return cgGet<{ data: { attributes: Attrs } }>(`/onchain/wallets/${addr}/pnl`, { networks: 'solana' }, 300);
}
