'use client';
import { useSyncExternalStore } from 'react';
import { currencyForLocale } from '@/lib/whatif';

const KEY = 'tc:currency';
const EVENT = 'tc:currency';

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? currencyForLocale(navigator.language);
  } catch {
    return 'usd';
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

/** Server and hydration render use USD; the stored or locale currency takes over right after. */
export function useCurrency(): string {
  return useSyncExternalStore(subscribe, read, () => 'usd');
}

export function setCurrency(cur: string) {
  try {
    localStorage.setItem(KEY, cur);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function formatMoney(usd: number, cur: string, fx: Record<string, number> | null): string {
  const rate = cur === 'usd' ? 1 : fx?.[cur];
  const [amount, code] = rate ? [usd * rate, cur] : [usd, 'usd'];
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: code.toUpperCase(),
    notation: Math.abs(amount) >= 100_000 ? 'compact' : 'standard',
    // Below 1: four significant digits ("$0.7297"), two for dust ("$0.0000065") so the figure fits its cell.
    ...(Math.abs(amount) >= 1 ? { maximumFractionDigits: Math.abs(amount) >= 100 ? 0 : 2 } : { maximumSignificantDigits: Math.abs(amount) >= 0.001 ? 4 : 2 }),
  }).format(amount);
}
