import { describe, expect, test } from 'vitest';
import { currencyForLocale, fxFromBtc, niceAmount, pct, periodsToShow, vsBtc } from '@/lib/whatif';

const DAY = 86_400;
const NOW = 1_765_000_000; // unix seconds

// [unixSec, o, h, l, c, v]
const candle = (t: number, c: number): [number, number, number, number, number, number] => [t, c, c, c, c, 0];
const btc = (tSec: number, p: number): [number, number] => [tSec * 1000, p];

describe('vsBtc', () => {
  test('token_down_btc_up', () => {
    const r = vsBtc([candle(NOW - 7 * DAY, 1.0), candle(NOW - 3 * DAY, 0.6), candle(NOW, 0.31)], [btc(NOW - 7 * DAY, 100), btc(NOW, 102)], 7);
    expect(r!.tokenPct).toBeCloseTo(-69, 5);
    expect(r!.btcPct).toBeCloseTo(2, 5);
    expect(r!.actualDays).toBe(7);
  });

  test('unsorted_candles_sorted', () => {
    const r = vsBtc([candle(NOW, 0.31), candle(NOW - 7 * DAY, 1.0)], [btc(NOW, 102), btc(NOW - 7 * DAY, 100)], 7);
    expect(r!.tokenPct).toBeCloseTo(-69, 5);
  });

  test('window_ignores_older_candles', () => {
    const r = vsBtc([candle(NOW - 30 * DAY, 10), candle(NOW - 1 * DAY, 2), candle(NOW, 3)], [btc(NOW - 30 * DAY, 50), btc(NOW - DAY, 100), btc(NOW, 110)], 1);
    expect(r!.tokenPct).toBeCloseTo(50, 5);
    expect(r!.btcPct).toBeCloseTo(10, 5);
  });

  test('young_pool_actual_days', () => {
    const r = vsBtc([candle(NOW - 3 * DAY, 1), candle(NOW, 2)], [btc(NOW - 30 * DAY, 90), btc(NOW - 3 * DAY, 100), btc(NOW, 100)], 30);
    expect(r!.actualDays).toBe(3);
    expect(r!.btcPct).toBeCloseTo(0, 5); // BTC measured from the pool's first candle, not 30 days ago
  });

  test('single_candle_null', () => {
    expect(vsBtc([candle(NOW, 1)], [btc(NOW, 100)], 7)).toBeNull();
    expect(vsBtc([], [btc(NOW, 100)], 7)).toBeNull();
  });
});

describe('currency', () => {
  test('fx_from_btc', () => {
    expect(fxFromBtc({ usd: 100_000, eur: 92_000, vnd: 2_600_000_000 })).toEqual({ usd: 1, eur: 0.92, vnd: 26_000 });
  });

  test('nice_amount_vnd_eur_usd', () => {
    expect(niceAmount(26_000)).toBe(3_000_000);
    expect(niceAmount(0.92)).toBe(90);
    expect(niceAmount(1)).toBe(100);
  });

  test('locale_map', () => {
    expect(currencyForLocale('vi-VN')).toBe('vnd');
    expect(currencyForLocale('en-GB')).toBe('gbp');
    expect(currencyForLocale('de-DE')).toBe('eur');
    expect(currencyForLocale('xx')).toBe('usd');
  });
});

describe('periodsToShow', () => {
  const r = (actualDays: number) => ({ actualDays, tokenPct: 0, btcPct: 0 });
  test('only_fully_covered_periods', () => {
    expect(periodsToShow({ 1: r(1), 7: r(7), 30: r(30) })).toEqual([1, 7, 30]);
    expect(periodsToShow({ 1: r(1), 7: r(2), 30: r(2) })).toEqual([1]);
  });
  test('falls_back_to_longest_partial', () => {
    expect(periodsToShow({ 1: null, 7: r(3), 30: r(3) })).toEqual([30]);
    expect(periodsToShow({ 1: null, 7: null, 30: null })).toEqual([]);
  });
});

describe('pct', () => {
  test('formats_signed_percent', () => {
    expect(pct(-69.04)).toBe('−69%');
    expect(pct(2.04)).toBe('+2.0%');
    expect(pct(-0.02)).toBe('0%');
  });
});
