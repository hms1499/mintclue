import { isAddress } from '@solana/kit';
import type { InputClass } from '@/lib/types';

const ALLOWED_HOSTS = ['pump.fun', 'dexscreener.com', 'birdeye.so', 'jup.ag', 'solscan.io', 'geckoterminal.com', 'coingecko.com'];
// Only these query keys may carry the token; `ref`, `maker` and others carry wallets.
const TOKEN_QUERY_KEYS = ['buy', 'outputMint', 'token', 'address'];
const BASE58_SIG = /^[1-9A-HJ-NP-Za-km-z]{86,88}$/;
const LOOKS_LIKE_URL = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}([/?#]|$)/i;

export function classifyInput(raw: string): InputClass {
  const s = raw.trim();
  if (!s) return { kind: 'empty' };
  if (s.length > 200) return { kind: 'too_long' };
  if (/[\u0000-\u001f\u007f<>{}]/.test(s)) return { kind: 'invalid_chars' };
  if (!s.includes(' ') && LOOKS_LIKE_URL.test(s)) return classifyLink(s);
  return classifyPlain(s);
}

function classifyLink(s: string): InputClass {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return { kind: 'text', query: s };
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (!ALLOWED_HOSTS.includes(host)) return { kind: 'unknown_link', host };

  const segments = url.pathname.split('/').filter(Boolean);
  if (host === 'coingecko.com') {
    const i = segments.indexOf('coins');
    if (i >= 0 && segments[i + 1]) return { kind: 'coingecko_coin', coinId: segments[i + 1] };
  }
  if (host === 'solscan.io' && segments[0] === 'tx' && segments[1] && BASE58_SIG.test(segments[1])) {
    return { kind: 'tx_signature', signature: segments[1] };
  }
  const fromPath = segments.find((seg) => isAddress(seg));
  if (fromPath) return { kind: 'solana_address', address: fromPath };
  for (const key of TOKEN_QUERY_KEYS) {
    const v = url.searchParams.get(key);
    if (v && isAddress(v)) return { kind: 'solana_address', address: v };
  }
  return { kind: 'unknown_link', host };
}

function classifyPlain(s: string): InputClass {
  // Solana first: some Solana addresses also match the legacy Bitcoin pattern.
  if (isAddress(s)) return { kind: 'solana_address', address: s };
  if (BASE58_SIG.test(s)) return { kind: 'tx_signature', signature: s };
  if (/^0x[0-9a-fA-F]{40}$/.test(s)) return { kind: 'evm_address', address: s };
  if (/^bc1[a-z0-9]{25,62}$/.test(s) || /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(s)) return { kind: 'btc_address', address: s };
  if (/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(s)) return { kind: 'tron_address', address: s };
  return { kind: 'text', query: s.replace(/^\$/, '') };
}

/** What the result may echo: a search as typed, a link as its site only (its query can hold a referrer's wallet). */
export function carry(q: string, mint: string): string {
  const s = q.trim();
  if (!s || s === mint) return '';
  const link = /^(https?:\/\/)?[^/\s]+\.[a-z]{2,}([/?#]|$)/i.test(s) && !s.includes(' ') ? URL.parse(/^https?:/i.test(s) ? s : `https://${s}`) : null;
  return link ? `${link.hostname.replace(/^www\./, '')}/` : s;
}
