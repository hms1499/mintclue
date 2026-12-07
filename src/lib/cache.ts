export type Cached<T> = { value: T; fetchedAt: number; stale: boolean };

export class BusyError extends Error {
  constructor(public retryAfterSec: number) {
    super(`busy, retry in ${retryAfterSec}s`);
    this.name = 'BusyError';
  }
}

type Entry = { value: unknown; fetchedAt: number; freshUntil: number; keepUntil: number };

const MAX_ENTRIES = 1000;
const KEEP_STALE_SEC = 3600;
const entries = new Map<string, Entry>(); // insertion order = LRU order
const inflight = new Map<string, Promise<Cached<unknown>>>();

function remember(key: string, e: Entry) {
  entries.delete(key);
  entries.set(key, e);
  if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value!);
}

/** `ttlSec` may depend on the fetched value (e.g. short TTL for a not-found result). */
export function getOrFetch<T>(key: string, ttlSec: number | ((value: T) => number), fetcher: () => Promise<T>): Promise<Cached<T>> {
  const now = Date.now();
  const hit = entries.get(key);
  if (hit && now >= hit.keepUntil) entries.delete(key);
  else if (hit && now < hit.freshUntil) {
    remember(key, hit);
    return Promise.resolve({ value: hit.value as T, fetchedAt: hit.fetchedAt, stale: false });
  }

  const pending = inflight.get(key);
  if (pending) return pending as Promise<Cached<T>>;

  const p = fetcher()
    .then((value) => {
      const t = Date.now();
      const ttl = typeof ttlSec === 'function' ? ttlSec(value) : ttlSec;
      remember(key, { value, fetchedAt: t, freshUntil: t + ttl * 1000, keepUntil: t + (ttl + KEEP_STALE_SEC) * 1000 });
      return { value, fetchedAt: t, stale: false };
    })
    .catch((err) => {
      const old = entries.get(key);
      if (old && Date.now() < old.keepUntil) return { value: old.value as T, fetchedAt: old.fetchedAt, stale: true };
      throw err;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p as Promise<Cached<unknown>>);
  return p;
}

let openUntil = 0;

export const circuit = {
  check(): void {
    const left = openUntil - Date.now();
    if (left > 0) throw new BusyError(Math.ceil(left / 1000));
  },
  trip(seconds = 30): void {
    openUntil = Date.now() + seconds * 1000;
  },
};
