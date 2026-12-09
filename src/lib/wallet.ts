import 'server-only';
import { walletBalances, walletPnl, num } from '@/lib/coingecko';
import { getConfig } from '@/lib/config';

export type Holding = {
  mint: string;
  name: string;
  symbol: string;
  valueUsd: number | null;
  listed: boolean;
  spam: boolean;
  realizedPnlUsd: number | null;
  unrealizedPnlUsd: number | null;
};
export type WalletReport = { totalValueUsd: number; holdings: Holding[]; pnlSupported: boolean; stale: boolean };

type Attrs = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const LINK_OR_LURE = /https?:|www\.|\.(com|io|xyz|net|org)\b|claim|visit|airdrop|reward/i;
// Latin mixed with Greek, Cyrillic or Armenian letters: "Τether" with a Greek Tau.
const LOOKALIKE = (s: string) => /[A-Za-z]/.test(s) && /[Ͱ-ϿЀ-ӿ԰-֏]/.test(s);

export function isSpam(listed: boolean, valueUsd: number | null, name: string, symbol: string): boolean {
  const text = `${name} ${symbol}`;
  return !listed && (valueUsd === null || valueUsd === 0 || LINK_OR_LURE.test(text) || LOOKALIKE(text));
}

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
        realizedPnlUsd: s ? num(s.realized_pnl_usd) : null,
        unrealizedPnlUsd: s ? num(s.unrealized_pnl_usd) : null,
      };
    })
    .sort((x, y) => Number(x.spam) - Number(y.spam) || (y.valueUsd ?? 0) - (x.valueUsd ?? 0));

  return { totalValueUsd: num(a1?.total_value_usd) ?? 0, holdings, pnlSupported, stale };
}
