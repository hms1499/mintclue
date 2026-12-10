import 'server-only';
import type { Cached } from '@/lib/cache';
import { btcDailyUsd, coinsList, fxRates, poolLock, poolOhlcvDay, searchCoins, tokenData, tokenInfo } from '@/lib/coingecko';
import { evaluate, LOCK_CHECK_MIN_POOL_DAYS } from '@/lib/rules';
import { readAccount, readMetadataMutable } from '@/lib/solana';
import { summarize } from '@/lib/summary';
import type { CheckStatus, PoolSummary, SourceRef, TokenFacts, TokenProfile, Verdict } from '@/lib/types';
import { fxFromBtc, rebasedSeries, vsBtc as compare, type VsBtc } from '@/lib/whatif';

export type TokenReport = {
  facts: TokenFacts;
  verdict: Verdict | null;
  vsBtc: Record<1 | 7 | 30, VsBtc | null> | null;
  fx: Record<string, number> | null;
  pool: PoolSummary | null;
  finding: string;
  coverageNote: string;
  holders: CheckStatus;
  /** Locked share of the reference pool; null when not checked (no pool, or still on its launchpad). */
  poolLock: CheckStatus | null;
  /** The pool is younger than the daily lock update, judged at the same moment as the rules. */
  lockTooNew: boolean;
  profile: TokenProfile | null;
  series: ReturnType<typeof rebasedSeries>;
  seriesSources: SourceRef[];
};

const NET = '/onchain/networks/solana';
const ok = <T>(r: PromiseSettledResult<T>): T | null => (r.status === 'fulfilled' ? r.value : null);
const src = (label: string, path: string, c: Cached<unknown>): SourceRef => ({ label, path, fetchedAt: c.fetchedAt, stale: c.stale });
// Best-effort pieces: any failure (busy, upstream error) just hides that section.
const maybe = <T>(p: Promise<T>): Promise<T | null> => p.catch(() => null);

export async function buildTokenReport(mint: string, account = readAccount(mint)): Promise<TokenReport> {
  const [infoR, dataR, accR] = await Promise.allSettled([tokenInfo(mint), tokenData(mint), account]);
  const infoC = ok(infoR);
  const dataC = ok(dataR);
  const accC = ok(accR);
  const info = infoC?.value;
  const data = dataC?.value;
  const rpcMint = accC?.value.kind === 'mint' ? accC.value : null;
  const infoSource = infoC ? src('CoinGecko token info', `${NET}/tokens/${mint}/info`, infoC) : undefined;
  const dataSource = dataC ? src('CoinGecko token data', `${NET}/tokens/${mint}`, dataC) : undefined;
  const rpcSource = rpcMint && accC ? src('Solana network', 'getAccountInfo', accC) : undefined;
  const coinId = info?.coinId ?? data?.coinId ?? null;
  let listingSource = infoSource;
  if (data?.coinId && !info?.coinId) listingSource = dataSource;
  if (!coinId && data && (!info || infoSource?.stale)) listingSource = dataSource;
  if (!info && !data) listingSource = infoSource && dataSource ? dataSource : undefined;
  const pool = data?.pool ?? null;
  const market = data?.market ?? (dataC ? 'missing' : 'unavailable');
  const holders = info?.distribution || info?.holdersCount != null ? 'checked' : infoC ? 'missing' : 'unavailable';
  const now = Date.now();

  const facts: TokenFacts = {
    address: mint,
    name: info?.name || data?.name || '',
    symbol: info?.symbol || data?.symbol || '',
    coinId,
    listingKnown: !!listingSource,
    gtVerified: info?.gtVerified ?? false,
    mintAuthority: rpcMint ? (rpcMint.mintAuthority ? 'yes' : 'no') : info?.mintAuthority ?? 'unknown',
    freezeAuthority: rpcMint ? (rpcMint.freezeAuthority ? 'yes' : 'no') : info?.freezeAuthority ?? 'unknown',
    isHoneypot: info?.isHoneypot ?? 'unknown',
    token2022: rpcMint?.token2022 ?? null,
    top10Pct: info?.top10Pct ?? null,
    liquidityUsd: pool?.reserveUsd ?? null,
    priceUsd: data?.priceUsd ?? null,
    poolCreatedAt: pool?.createdAt ?? null,
    launchComplete: info?.launchComplete ?? data?.launchComplete ?? null,
    sameNameAs: null,
    market,
    lockedLiquidityPct: null,
    metadataMutable: rpcMint?.token2022?.metadataUpdatable == null ? 'unknown' : rpcMint.token2022.metadataUpdatable ? 'yes' : 'no',
    sources: { info: infoSource, data: dataSource, listing: listingSource, rpc: rpcSource },
  };
  if (facts.metadataMutable !== 'unknown') facts.sources.metadata = rpcSource;
  const unlisted = facts.listingKnown && !facts.coinId;
  const lockCall = pool && facts.launchComplete !== false ? maybe(poolLock(pool.address)) : null;
  // Only unlisted tokens get the name-change rule; Token-2022 mints already answered from their extension.
  const metaCall = unlisted && facts.metadataMutable === 'unknown' && rpcMint?.token2022?.metadataUpdatable == null ? maybe(readMetadataMutable(mint)) : null;

  const [same, btcCmp, fxC, lockC, metaC] = await Promise.all([
    facts.symbol ? maybe(sameNameAs(mint, facts.symbol, facts.coinId)) : null,
    pool ? maybe(btcComparison(pool.address, mint)) : null,
    maybe(fxRates()),
    lockCall,
    metaCall,
  ]);
  const poolLockStatus: CheckStatus | null = !lockCall ? null : !lockC ? 'unavailable' : lockC.value === null ? 'missing' : 'checked';
  if (lockC && pool) {
    facts.lockedLiquidityPct = lockC.value;
    facts.sources.pool = src('CoinGecko pool data', `${NET}/pools/${pool.address}`, lockC);
  }
  if (metaC) {
    facts.metadataMutable = metaC.value;
    facts.sources.metadata = src('Solana network', 'getAccountInfo (token metadata)', metaC);
  }
  if (same) {
    facts.sameNameAs = same.match;
    facts.sources.search = same.source;
  }

  const hasIdentity = facts.listingKnown && !!(facts.name || facts.symbol || facts.coinId);
  const controlsChecked = !!rpcMint;
  const usesStaleData = Object.values(facts.sources).some((source) => source?.stale);
  const tickerChecked = !facts.symbol || same?.checked;
  const evaluated = evaluate(facts, now);
  const first = evaluated.reasons[0];
  const coverageNote = [
    !hasIdentity && (facts.listingKnown ? 'No token details found on CoinGecko' : 'Token identity unavailable'),
    !tickerChecked && 'Ticker comparison unavailable',
    market === 'unavailable' && 'Market data unavailable',
    market === 'missing' && first?.code !== 'no_market' && 'No pool found on CoinGecko',
    market === 'checked' && facts.liquidityUsd === null && 'Pool size unavailable',
    !controlsChecked && 'Creator controls unavailable',
    unlisted && poolLockStatus === 'unavailable' && 'Pool lock status unavailable',
    metaCall && !metaC && 'Name-change check unavailable',
    facts.launchComplete !== false && holders !== 'checked' && (holders === 'missing' ? 'No holder data found on CoinGecko' : 'Holder data unavailable'),
    usesStaleData && 'Some data is from an earlier check',
  ].filter(Boolean).join('. ');

  const complete = hasIdentity && !listingSource?.stale && tickerChecked && !facts.sources.search?.stale &&
    market === 'checked' && facts.liquidityUsd !== null &&
    !dataSource?.stale && controlsChecked && !rpcSource?.stale;
  const verdict = evaluated.level !== 'ok' || complete ? evaluated : null;
  const reason = verdict?.reasons[0]?.text;

  return {
    facts,
    verdict,
    pool,
    finding: reason ? `${reason}.` : summarize(facts),
    coverageNote: coverageNote ? `${coverageNote}.` : '',
    holders,
    poolLock: poolLockStatus,
    lockTooNew: facts.poolCreatedAt !== null && now - facts.poolCreatedAt < LOCK_CHECK_MIN_POOL_DAYS * 86_400_000,
    vsBtc: btcCmp?.value ?? null,
    fx: fxC?.value ? fxFromBtc(fxC.value) : null,
    profile:
      info || data
        ? {
            imageUrl: info?.imageUrl ?? null,
            description: info?.description ?? null,
            website: info?.website ?? null,
            twitter: info?.twitter ?? null,
            holdersCount: info?.holdersCount ?? null,
            distribution: info?.distribution ?? null,
            priceChange24h: pool?.priceChange24h ?? null,
          }
        : null,
    series: btcCmp?.series ?? null,
    seriesSources: btcCmp?.sources ?? [],
  };
}

async function sameNameAs(address: string, symbol: string, coinId: string | null) {
  const cached = await searchCoins(symbol);
  const coins = cached.value ?? [];
  const own = coins.find((c) => c.id === coinId)?.market_cap_rank ?? Infinity;
  const candidates = coins
    .filter((c) => c.symbol.toLowerCase() === symbol.toLowerCase() && c.id !== coinId && c.market_cap_rank !== null)
    .filter((c) => c.market_cap_rank! < own)
    .sort((a, b) => a.market_cap_rank! - b.market_cap_rank!);
  const searchSource = src('CoinGecko search', '/search', cached);
  if (!candidates.length) return { match: null, source: searchSource, checked: !!cached.value };
  const list = await maybe(coinsList());
  const solanaMint = (id: string) => list?.value?.find((coin) => coin.id === id)?.platforms.solana || null;
  const distinct = candidates.filter((coin) => solanaMint(coin.id) !== address);
  const best = distinct.find((coin) => solanaMint(coin.id)) ?? distinct[0];
  if (!best) return { match: null, source: searchSource, checked: !!list?.value };
  const mint = solanaMint(best.id);
  const source = mint && list ? src('CoinGecko search and coin list', '/search and /coins/list', {
    ...cached, fetchedAt: Math.min(cached.fetchedAt, list.fetchedAt), stale: cached.stale || list.stale,
  }) : searchSource;
  return { match: { coinId: best.id, name: best.name, rank: best.market_cap_rank!, mint }, source, checked: !!list?.value };
}

async function btcComparison(pool: string, mint: string) {
  const [candles, btc] = await Promise.all([poolOhlcvDay(pool, mint), btcDailyUsd()]);
  if (!candles.value || !btc.value) return null;
  const value = {
    1: compare(candles.value, btc.value, 1),
    7: compare(candles.value, btc.value, 7),
    30: compare(candles.value, btc.value, 30),
  };
  return {
    value,
    series: rebasedSeries(candles.value, btc.value),
    sources: [src('CoinGecko pool price history', `${NET}/pools/${pool}/ohlcv/day`, candles), src('CoinGecko Bitcoin price history', '/coins/bitcoin/market_chart', btc)],
  };
}

