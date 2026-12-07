import 'server-only';
import type { Cached } from '@/lib/cache';
import { btcDailyUsd, coinsList, fxRates, poolOhlcvDay, searchCoins, tokenData, tokenInfo } from '@/lib/coingecko';
import { evaluate } from '@/lib/rules';
import { classifyAccount } from '@/lib/solana';
import type { AccountKind, SourceRef, TokenData, TokenFacts, TokenInfo, TokenProfile, Tri, Verdict } from '@/lib/types';
import { fxFromBtc, rebasedSeries, vsBtc as compare, type VsBtc } from '@/lib/whatif';

export type TokenReport = {
  facts: TokenFacts;
  verdict: Verdict | null;
  vsBtc: Record<1 | 7 | 30, VsBtc | null> | null;
  fx: Record<string, number> | null;
  stale: boolean;
  partial: boolean;
  /** epoch ms when the report was assembled; ages are measured from it */
  generatedAt: number;
  profile: TokenProfile | null;
  series: ReturnType<typeof rebasedSeries>;
};

const NET = '/onchain/networks/solana';
const ok = <T>(r: PromiseSettledResult<T>): T | null => (r.status === 'fulfilled' ? r.value : null);
const src = (label: string, path: string, c: { fetchedAt: number }): SourceRef => ({ label, path, fetchedAt: c.fetchedAt });
// Best-effort pieces: any failure (busy, upstream error) just hides that section.
const maybe = <T>(p: Promise<T>): Promise<T | null> => p.catch(() => null);

export async function buildTokenReport(mint: string): Promise<TokenReport> {
  const [infoR, dataR, accR] = await Promise.allSettled([tokenInfo(mint), tokenData(mint), classifyAccount(mint)]);
  const infoC = ok(infoR);
  const dataC = ok(dataR);
  const acc = ok(accR);
  const info: TokenInfo | null = infoC?.value ?? null;
  const data: TokenData | null = dataC?.value ?? null;
  const rpcMint = acc?.kind === 'mint' ? (acc as Extract<AccountKind, { kind: 'mint' }>) : null;
  const partial = !infoC && !dataC;

  const fromRpc = (v: string | null | undefined): Tri => (rpcMint ? (v ? 'yes' : 'no') : 'unknown');
  const authority = (cg: Tri | undefined, rpc: string | null | undefined): Tri => (cg && cg !== 'unknown' ? cg : fromRpc(rpc));
  const reserves = (data?.pools ?? []).map((p) => p.reserveUsd).filter((r): r is number => r !== null);
  const created = (data?.pools ?? []).map((p) => p.createdAt).filter((t): t is number => t !== null);
  const now = Date.now();

  const facts: TokenFacts = {
    address: mint,
    name: info?.name || data?.name || '',
    symbol: info?.symbol || data?.symbol || '',
    coinId: info?.coinId ?? data?.coinId ?? null,
    gtVerified: info?.gtVerified ?? false,
    mintAuthority: authority(info?.mintAuthority, rpcMint?.mintAuthority),
    freezeAuthority: authority(info?.freezeAuthority, rpcMint?.freezeAuthority),
    isHoneypot: info?.isHoneypot ?? 'unknown',
    token2022: rpcMint?.token2022 ?? null,
    top10Pct: info?.top10Pct ?? null,
    // Launchpad tokens often have no total reserve yet; their pools still report one.
    liquidityUsd: data?.liquidityUsd ?? (reserves.length ? reserves.reduce((a, b) => a + b, 0) : null),
    priceUsd: data?.priceUsd ?? null,
    poolCreatedAt: created.length ? Math.min(...created) : null,
    topPool: data?.pools[0]?.address ?? null,
    launchComplete: info?.launchComplete ?? data?.launchComplete ?? null,
    sameNameAs: null,
    hasMarketData: !!data && (data.priceUsd !== null || data.pools.length > 0),
    sources: {
      ...(infoC && { info: src('CoinGecko token info', `${NET}/tokens/${mint}/info`, infoC) }),
      ...(dataC && { data: src('CoinGecko token data', `${NET}/tokens/${mint}`, dataC) }),
      ...(rpcMint && { rpc: { label: 'Solana RPC', path: 'getAccountInfo', fetchedAt: now } }),
    },
  };

  const [same, btcCmp, fxC] = await Promise.all([
    facts.symbol && !partial ? maybe(sameNameAs(facts.symbol, facts.coinId)) : null,
    facts.topPool ? maybe(btcComparison(facts.topPool, mint)) : null,
    maybe(fxRates()),
  ]);
  if (same) {
    facts.sameNameAs = same.match;
    facts.sources.search = src('CoinGecko search', '/search', same.cached);
  }
  const pieces: (Cached<unknown> | null)[] = [infoC, dataC, same?.cached ?? null, fxC, ...(btcCmp?.cached ?? [])];

  return {
    facts,
    verdict: partial ? null : evaluate(facts, now),
    vsBtc: btcCmp?.value ?? null,
    fx: fxC?.value ? fxFromBtc(fxC.value) : null,
    stale: pieces.some((p) => p?.stale),
    partial,
    generatedAt: now,
    profile:
      info || data
        ? {
            imageUrl: info?.imageUrl ?? null,
            description: info?.description ?? null,
            website: info?.website ?? null,
            twitter: info?.twitter ?? null,
            holdersCount: info?.holdersCount ?? null,
            distribution: info?.distribution ?? null,
            priceChange24h: data?.priceChange24h ?? null,
          }
        : null,
    series: btcCmp?.series ?? null,
  };
}

async function sameNameAs(symbol: string, coinId: string | null) {
  const cached = await searchCoins(symbol);
  const coins = cached.value ?? [];
  const own = coins.find((c) => c.id === coinId)?.market_cap_rank ?? Infinity;
  const best = coins
    .filter((c) => c.symbol.toLowerCase() === symbol.toLowerCase() && c.id !== coinId && c.market_cap_rank !== null)
    .sort((a, b) => a.market_cap_rank! - b.market_cap_rank!)[0];
  if (!best || (coinId !== null && best.market_cap_rank! >= own)) return { match: null, cached };
  const list = (await maybe(coinsList()))?.value ?? [];
  const mint = list.find((c) => c.id === best.id)?.platforms.solana || null;
  return { match: { coinId: best.id, name: best.name, rank: best.market_cap_rank!, mint }, cached };
}

async function btcComparison(pool: string, mint: string) {
  const [candles, btc] = await Promise.all([poolOhlcvDay(pool, mint), btcDailyUsd()]);
  if (!candles.value || !btc.value) return null;
  const value = {
    1: compare(candles.value, btc.value, 1),
    7: compare(candles.value, btc.value, 7),
    30: compare(candles.value, btc.value, 30),
  };
  return { value, series: rebasedSeries(candles.value, btc.value), cached: [candles, btc] };
}

