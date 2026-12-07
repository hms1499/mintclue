import 'server-only';
import { newPools, trendingPools } from '@/lib/coingecko';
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

export function trendingRows(rows: PoolRow[], n = 5): PoolRow[] {
  return rows.filter(safe).slice(0, n);
}

/** The most-repeated safe name among new pools with at least two different tokens, oldest launch first. */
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

/** Distinct new tokens and the minutes their pools span (at least 1). */
export function newTokenStats(rows: PoolRow[]): { count: number; minutes: number } {
  const times = rows.map((r) => r.createdAt).filter((t): t is number => t !== null);
  const span = times.length ? Math.max(...times) - Math.min(...times) : 0;
  return { count: new Set(rows.map((r) => r.address)).size, minutes: Math.max(1, Math.ceil(span / 60_000)) };
}

export type HomeFeed = {
  trending: PoolRow[];
  unlistedTrending: number;
  trendingTotal: number;
  stats: { count: number; minutes: number };
  repeated: { name: string; tokens: PoolRow[] } | null;
  fetchedAt: number;
};

/** Live context for the home page; any failure hides the live parts instead of breaking the page. */
export async function getHomeFeed(): Promise<HomeFeed | null> {
  try {
    const [t, n] = await Promise.all([trendingPools(), newPools()]);
    if (!t.value || !n.value) return null;
    return {
      trending: trendingRows(t.value),
      unlistedTrending: t.value.filter((r) => !r.listed).length,
      trendingTotal: t.value.length,
      stats: newTokenStats(n.value),
      repeated: repeatedName(n.value),
      fetchedAt: Math.min(t.fetchedAt, n.fetchedAt),
    };
  } catch {
    return null;
  }
}
