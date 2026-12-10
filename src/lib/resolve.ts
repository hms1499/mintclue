import 'server-only';
import { BusyError } from '@/lib/cache';
import { coinsList, safeImage, searchCoins, searchPools } from '@/lib/coingecko';
import { classifyInput } from '@/lib/input/classify';
import { classifyAccount } from '@/lib/solana';
import { logUnmatched } from '@/lib/store';
import type { Choice, CoinListEntry, ExplainCode, Resolution } from '@/lib/types';

type CoinLike = { id: string; name?: string; symbol?: string; market_cap_rank?: number | null; thumb?: string };

const MAX_LISTED = 5;
const MAX_UNLISTED = 10;
const MAJOR_COIN_RANK = 100;
const LOGGED: ExplainCode[] = ['no_match', 'unknown_link', 'invalid_chars'];

export async function resolveQuery(raw: string): Promise<Resolution> {
  let r: Resolution;
  try {
    r = await resolve(raw);
  } catch (e) {
    if (!(e instanceof BusyError)) throw e;
    r = { type: 'explain', code: 'busy', retryAfterSec: e.retryAfterSec };
  }
  if (r.type === 'explain' && LOGGED.includes(r.code)) await logUnmatched(raw.trim().toLowerCase().slice(0, 200), r.code);
  return r;
}

async function resolve(raw: string): Promise<Resolution> {
  const c = classifyInput(raw);
  switch (c.kind) {
    case 'empty':
    case 'too_long':
    case 'invalid_chars':
      return { type: 'explain', code: c.kind };
    case 'tx_signature':
      return { type: 'explain', code: 'tx_signature', detail: c.signature };
    case 'evm_address':
    case 'btc_address':
    case 'tron_address':
      return { type: 'explain', code: c.kind, detail: c.address };
    case 'unknown_link':
      return { type: 'explain', code: 'unknown_link', detail: c.host }; // never fetched
    case 'solana_address':
      return fromAddress(c.address);
    case 'coingecko_coin':
      return fromCoins(c.coinId, [{ id: c.coinId }], false);
    case 'text':
      return fromCoins(c.query, null, true);
  }
}

async function fromAddress(address: string): Promise<Resolution> {
  const acc = await classifyAccount(address);
  if (acc.kind === 'mint') return acc.isNft ? { type: 'explain', code: 'nft' } : { type: 'token', mint: address };
  if (acc.kind === 'token_account') return { type: 'token', mint: acc.mint };
  if (acc.kind === 'wallet') return { type: 'wallet', address };
  const pools = (await searchPools(address)).value ?? [];
  const base = pools.find((p) => p.base)?.base;
  return base ? { type: 'token', mint: base.address } : { type: 'explain', code: 'no_match' };
}

// Unranked coins (CoinGecko leaves wrapped tokens unranked) go last, keeping search order.
const byRank = (a: CoinLike, b: CoinLike) => (a.market_cap_rank ?? Infinity) - (b.market_cap_rank ?? Infinity);

function listedChoices(coins: CoinLike[], list: CoinListEntry[]): Choice[] {
  return coins
    .map((coin) => ({ coin, entry: list.find((e) => e.id === coin.id) }))
    .filter(({ entry }) => !!entry?.platforms.solana)
    .sort((a, b) => byRank(a.coin, b.coin))
    .slice(0, MAX_LISTED)
    .map(({ coin, entry }) => ({
      mint: entry!.platforms.solana!,
      name: coin.name ?? entry!.name,
      symbol: (coin.symbol ?? entry!.symbol).toUpperCase(),
      listed: true,
      coinId: coin.id,
      rank: coin.market_cap_rank ?? null,
      imageUrl: safeImage(coin.thumb),
    }));
}

/** The best-ranked CoinGecko-listed Solana token for a search, the one a lookalike is most likely copying. */
export async function topListedOnSolana(query: string): Promise<Choice | null> {
  const [coinsC, listC] = await Promise.all([searchCoins(query), coinsList()]);
  return listedChoices(coinsC.value ?? [], listC.value ?? [])[0] ?? null;
}

/** Listed Solana versions of a coin that is not on Solana (e.g. wrapped BTC for Bitcoin). */
async function solanaVersionsOf(name: string, list: CoinListEntry[]): Promise<Choice[]> {
  const coins = (await searchCoins(`wrapped ${name}`)).value ?? [];
  return listedChoices(coins, list);
}

async function fromCoins(query: string, only: { id: string }[] | null, withUnlisted: boolean): Promise<Resolution> {
  const [coinsC, poolsC, listC] = await Promise.all([
    only ? null : searchCoins(query),
    withUnlisted ? searchPools(query) : null,
    coinsList(),
  ]);
  const list = listC.value ?? [];
  const coins: CoinLike[] =
    only?.map((o) => {
      const e = list.find((x) => x.id === o.id);
      return { id: o.id, name: e?.name, symbol: e?.symbol, market_cap_rank: null };
    }) ?? coinsC?.value ?? [];

  const listed = listedChoices(coins, list);
  const listedMints = new Set(listed.map((c) => c.mint));
  const seen = new Set<string>();
  // Unlisted pools report their own size; never order or trust them by it.
  const unlisted: Choice[] = (poolsC?.value ?? [])
    .flatMap((p) => (p.base && p.base.coinId === null ? [p.base] : []))
    .filter((b) => !listedMints.has(b.address) && !seen.has(b.address) && seen.add(b.address))
    .slice(0, MAX_UNLISTED)
    .map((b) => ({ mint: b.address, name: b.name, symbol: b.symbol, listed: false, coinId: null, rank: null }));

  const best = coins.filter((c) => c.market_cap_rank != null).sort(byRank)[0];
  const bestOnSolana = best && !!list.find((e) => e.id === best.id)?.platforms.solana;
  if ((best && best.market_cap_rank! <= MAJOR_COIN_RANK && !bestOnSolana) || (only && listed.length === 0 && coins[0]?.name)) {
    const coin = best && !bestOnSolana ? best : coins[0];
    // Keep the unlisted Solana tokens using the name: they are what a newcomer was most likely sent.
    return { type: 'explain', code: 'non_solana_coin', detail: coin.name, solanaVersions: await solanaVersionsOf(coin.name!, list), unlisted };
  }
  if (listed.length === 1 && unlisted.length === 0) return { type: 'token', mint: listed[0].mint };
  if (listed.length === 0 && unlisted.length === 0) return { type: 'explain', code: 'no_match' };
  return { type: 'choices', query, listed, unlisted };
}
