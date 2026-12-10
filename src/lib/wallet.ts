import 'server-only';
import { topCoins, walletBalances, walletPnl, num } from '@/lib/coingecko';
import { getConfig } from '@/lib/config';

export type Holding = {
  mint: string;
  name: string;
  symbol: string;
  valueUsd: number | null;
  listed: boolean;
  spam: boolean;
  /** Not listed, but named or with the ticker of like a top-250 coin: "Ethereum" that is not Ethereum. */
  lookalike: boolean;
  realizedPnlUsd: number | null;
  unrealizedPnlUsd: number | null;
};
export type WalletReport = {
  /** Listed tokens only: unlisted values are self-reported and easy to inflate. */
  listedValueUsd: number;
  unlistedValueUsd: number;
  holdings: Holding[];
  pnlSupported: boolean;
  stale: boolean;
};

type Attrs = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const LINK_OR_LURE = /https?:|www\.|\.(com|io|xyz|net|org)\b|claim|visit|airdrop|reward/i;
// Latin mixed with Greek, Cyrillic or Armenian letters: "Τether" with a Greek Tau.
const LOOKALIKE = (s: string) => /[A-Za-z]/.test(s) && /[Ͱ-ϿЀ-ӿ԰-֏]/.test(s);

export function isSpam(listed: boolean, valueUsd: number | null, name: string, symbol: string): boolean {
  const text = `${name} ${symbol}`;
  return !listed && (valueUsd === null || valueUsd === 0 || LINK_OR_LURE.test(text) || LOOKALIKE(text));
}

export const WALLET_PLAN_NOTICE = {
  title: 'Wallet scan is not available on this data plan.',
  body: 'Paste a token address to check one token.',
};

export async function buildWalletReport(address: string): Promise<WalletReport | { unavailable: true }> {
  if (getConfig().cgPlan !== 'analyst') return { unavailable: true };

  const first = await walletBalances(address, 1);
  const a1: Attrs | undefined = first.value?.data?.attributes;
  const balances: Attrs[] = [...(a1?.balances ?? [])];
  let stale = first.stale;
  if (balances.length >= 100) {
    const second = await walletBalances(address, 2).catch(() => null);
    balances.push(...(((second?.value?.data?.attributes)?.balances ?? []) as Attrs[]));
    stale ||= !!second?.stale;
  }

  const pnl = await walletPnl(address).catch(() => null);
  const pa = pnl?.value?.data?.attributes;
  const stats: Attrs[] = (pa?.token_stats ?? []).filter((s: Attrs) => !s.network || s.network === 'solana');
  const pnlSupported = (pa?.networks ?? []).includes('solana') && stats.length > 0;
  const statFor = (mint: string) => (pnlSupported ? stats.find((s) => (s.address ?? s.token_address) === mint) : undefined);

  // Only the largest coins: matching every listed name flags "Horse" or "B" because some tiny coin shares it.
  const top = await topCoins().catch(() => null);
  const key = (s: string) => s.trim().toLowerCase();
  const topNames = new Set((top?.value ?? []).flatMap((c) => [key(c.name), key(c.symbol)]));

  const holdings = balances
    .filter((b) => (b.network ?? 'solana') === 'solana')
    .map((b): Holding => {
      const listed = !!b.coingecko_coin_id;
      const valueUsd = num(b.value_usd);
      const name = b.name ?? '';
      const symbol = b.symbol ?? '';
      const s = statFor(b.address);
      // No verdict here: balances lack the RPC and holder facts, so it could disagree with /t/<mint>, which each row links to.
      return {
        mint: b.address, name, symbol, valueUsd, listed,
        spam: isSpam(listed, valueUsd, name, symbol),
        lookalike: !listed && [name, symbol].some((t) => !!key(t) && topNames.has(key(t))),
        realizedPnlUsd: s ? num(s.realized_pnl_usd) : null,
        unrealizedPnlUsd: s ? num(s.unrealized_pnl_usd) : null,
      };
    })
    .sort((x, y) => Number(x.spam) - Number(y.spam) || (y.valueUsd ?? 0) - (x.valueUsd ?? 0));

  const sum = (hs: Holding[]) => hs.reduce((t, h) => t + (h.valueUsd ?? 0), 0);
  return { listedValueUsd: sum(holdings.filter((h) => h.listed)), unlistedValueUsd: sum(holdings.filter((h) => !h.listed)), holdings, pnlSupported, stale };
}
