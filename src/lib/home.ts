import 'server-only';
import { newPools, safeImage, topCoins, trendingPools } from '@/lib/coingecko';
import type { PoolRow } from '@/lib/types';

// Live token names can be slurs or lures. shortcut: a small blocklist, extend it when the unmatched log shows misses.
const BLOCKED = /n[i1]gg|f[a4]gg?[o0]?t|f[a4]g\b|retard|cuck|rap(e|ist)|nazi|hitler|kike|spic\b|chink|tranny|whore|slut|cunt|fuck|shit|porn|\bsex|\bcum\b|dick|cock|puss(y|ie)|scam/;
const LINK = /https?:|www\.|\.(com|io|xyz|net|org|fun|app)\b/;
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '@': 'a', $: 's', '5': 's' };

/** Whether a live token name or symbol may be shown on the home page. */
export function isDisplaySafe(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 32 || LINK.test(t.toLowerCase())) return false;
  const plain = t.toLowerCase().replace(/[013@$45]/g, (c) => LEET[c] ?? c);
  return !BLOCKED.test(plain);
}

const safe = (r: PoolRow) => isDisplaySafe(r.name) && isDisplaySafe(r.symbol);

/** The most-repeated safe name among new pools with at least two different tokens, oldest pool first. */
export function repeatedName(rows: PoolRow[]): { name: string; tokens: PoolRow[] } | null {
  const groups = new Map<string, Map<string, PoolRow>>();
  for (const r of rows.filter(safe)) {
    const key = r.name.trim().toLowerCase();
    const byAddress = groups.get(key) ?? new Map<string, PoolRow>();
    const seen = byAddress.get(r.address);
    // keep the earliest pool of each token
    if (!seen || (r.createdAt ?? Infinity) < (seen.createdAt ?? Infinity)) byAddress.set(r.address, r);
    groups.set(key, byAddress);
  }
  const best = [...groups.values()].sort((a, b) => b.size - a.size)[0];
  if (!best || best.size < 2) return null;
  const tokens = [...best.values()].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  return { name: tokens[0].name.trim(), tokens };
}

/** "4 seconds", "12 minutes", "3 hours": how close together a set of pools opened. */
export function spanText(ms: number): string {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return `${s} ${s === 1 ? 'second' : 'seconds'}`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} ${m === 1 ? 'minute' : 'minutes'}`;
  const h = Math.round(m / 60);
  return `${h} ${h === 1 ? 'hour' : 'hours'}`;
}

/** The scrolling strip: safe names, one row per token, trending first then new pools. */
export function stripRows(trending: PoolRow[], fresh: PoolRow[], n = 16): PoolRow[] {
  const seen = new Set<string>();
  return [...trending, ...fresh].filter((r) => safe(r) && !seen.has(r.address) && !!seen.add(r.address)).slice(0, n);
}

/** Logos of well-known Solana tokens for the home page's examples and statement, by CoinGecko id. */
export const LOGO_IDS = ['official-trump', 'bonk', 'usd-coin', 'jupiter-exchange-solana', 'dogwifcoin', 'solana'] as const;
export type Logos = Partial<Record<(typeof LOGO_IDS)[number], string>>;

export async function getHomeLogos(): Promise<Logos> {
  try {
    const coins = (await topCoins()).value ?? [];
    return Object.fromEntries(LOGO_IDS.flatMap((id) => {
      const url = safeImage(coins.find((c) => c.id === id)?.image);
      return url ? [[id, url]] : [];
    }));
  } catch {
    return {}; // logos are decoration: the page reads the same without them
  }
}

export function distinctTokens(rows: PoolRow[]): number {
  return new Set(rows.map((r) => r.address)).size;
}

export type HomeFeed = {
  strip: PoolRow[];
  unlistedTrending: number;
  trendingTotal: number;
  newPoolTokens: number;
  repeated: { name: string; tokens: PoolRow[] } | null;
  fetchedAt: number;
  stale: boolean;
};

/** Live context for the home page; any failure hides the live parts instead of breaking the page. */
export async function getHomeFeed(): Promise<HomeFeed | null> {
  try {
    const [t, n] = await Promise.all([trendingPools(), newPools()]);
    if (!t.value || !n.value) return null;
    return {
      strip: stripRows(t.value, n.value),
      unlistedTrending: t.value.filter((r) => !r.listed).length,
      trendingTotal: t.value.length,
      newPoolTokens: distinctTokens(n.value),
      repeated: repeatedName(n.value),
      fetchedAt: Math.min(t.fetchedAt, n.fetchedAt),
      stale: t.stale || n.stale,
    };
  } catch {
    return null;
  }
}
