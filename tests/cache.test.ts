import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { BusyError, circuit, getOrFetch } from '@/lib/cache';

let n = 0;
const key = () => `k${++n}`; // module-level cache persists across tests

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('getOrFetch', () => {
  test('cache_hit_within_ttl', async () => {
    const k = key();
    const fetcher = vi.fn().mockResolvedValueOnce('a').mockResolvedValueOnce('b');
    expect((await getOrFetch(k, 60, fetcher)).value).toBe('a');
    vi.advanceTimersByTime(59_000);
    const hit = await getOrFetch(k, 60, fetcher);
    expect(hit).toMatchObject({ value: 'a', stale: false });
    expect(fetcher).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2_000);
    expect((await getOrFetch(k, 60, fetcher)).value).toBe('b');
  });

  test('dedupes_inflight', async () => {
    const k = key();
    let resolve!: (v: string) => void;
    const fetcher = vi.fn(() => new Promise<string>((r) => (resolve = r)));
    const all = Promise.all(Array.from({ length: 50 }, () => getOrFetch(k, 60, fetcher)));
    resolve('x');
    const results = await all;
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(results.every((r) => r.value === 'x')).toBe(true);
  });

  test('stale_on_error', async () => {
    const k = key();
    await getOrFetch(k, 60, async () => 'old');
    vi.advanceTimersByTime(120_000);
    const r = await getOrFetch(k, 60, async () => {
      throw new Error('upstream down');
    });
    expect(r).toMatchObject({ value: 'old', stale: true });
  });

  test('throws_busy_when_no_stale', async () => {
    await expect(
      getOrFetch(key(), 60, async () => {
        throw new BusyError(30);
      }),
    ).rejects.toBeInstanceOf(BusyError);
  });

  test('failed_fetch_is_not_cached', async () => {
    const k = key();
    await expect(getOrFetch(k, 60, async () => Promise.reject(new Error('x')))).rejects.toThrow('x');
    expect((await getOrFetch(k, 60, async () => 'ok')).value).toBe('ok');
  });
});

describe('circuit', () => {
  test('circuit_open_then_closes', () => {
    circuit.trip();
    let err: unknown;
    try {
      circuit.check();
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(BusyError);
    expect((err as BusyError).retryAfterSec).toBeGreaterThan(0);
    expect((err as BusyError).retryAfterSec).toBeLessThanOrEqual(30);
    vi.advanceTimersByTime(30_000);
    expect(() => circuit.check()).not.toThrow();
  });
});
