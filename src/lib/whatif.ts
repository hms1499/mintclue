export type VsBtc = { actualDays: number; tokenPct: number; btcPct: number };

const DAY_SEC = 86_400;

/** tokenCandles: pool OHLCV `[unixSec, o, h, l, c, v]`; btcPrices: `[unixMs, usd]`. */
export function vsBtc(tokenCandles: [number, number, ...number[]][], btcPrices: [number, number][], days: 1 | 7 | 30): VsBtc | null {
  const candles = [...tokenCandles].sort((a, b) => a[0] - b[0]);
  if (candles.length < 2 || btcPrices.length === 0) return null;
  const last = candles[candles.length - 1];
  const first = candles.find((c) => c[0] >= last[0] - days * DAY_SEC)!;
  if (first === last) return null;
  const close = (c: [number, number, ...number[]]) => c[4] as number;
  const btcAt = (sec: number) =>
    btcPrices.reduce((best, p) => (Math.abs(p[0] - sec * 1000) < Math.abs(best[0] - sec * 1000) ? p : best))[1];
  const pct = (from: number, to: number) => ((to - from) / from) * 100;
  return {
    actualDays: Math.round((last[0] - first[0]) / DAY_SEC),
    tokenPct: pct(close(first), close(last)),
    btcPct: pct(btcAt(first[0]), btcAt(last[0])),
  };
}

/** prices: BTC priced in each currency → units of each currency per 1 USD. */
export function fxFromBtc(prices: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(prices).map(([cur, p]) => [cur, p / prices.usd]));
}

/** About 100 USD in the given currency, rounded to one significant digit. */
export function niceAmount(fxRate: number): number {
  const x = 100 * fxRate;
  const m = 10 ** Math.floor(Math.log10(x));
  return Math.round(x / m) * m;
}

const EURO = ['AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK'];
const BY_REGION: Record<string, string> = {
  GB: 'gbp', JP: 'jpy', IN: 'inr', ID: 'idr', VN: 'vnd', PH: 'php', NG: 'ngn', BR: 'brl', TR: 'try',
  KR: 'krw', AU: 'aud', CA: 'cad', SG: 'sgd', MY: 'myr', TH: 'thb',
  ...Object.fromEntries(EURO.map((r) => [r, 'eur'])),
};
const BY_LANGUAGE: Record<string, string> = { vi: 'vnd', ja: 'jpy', ko: 'krw', th: 'thb', id: 'idr', tr: 'try', ms: 'myr' };

export function currencyForLocale(locale: string): string {
  const [lang, region] = locale.split(/[-_]/);
  return BY_REGION[region?.toUpperCase()] ?? BY_LANGUAGE[lang?.toLowerCase()] ?? 'usd';
}

/** Periods whose price history is fully covered; if none, the longest partial one. */
export function periodsToShow(data: Record<1 | 7 | 30, VsBtc | null>): (1 | 7 | 30)[] {
  const all = ([1, 7, 30] as const).filter((d) => data[d]);
  const full = all.filter((d) => data[d]!.actualDays >= d);
  return full.length ? full : all.slice(-1);
}

/** "+2.0%", "−69%", "0%": one decimal under 10, the same neutral form for gains and losses. */
export function pct(n: number): string {
  const a = Math.abs(n);
  const text = a >= 10 ? a.toFixed(0) : a.toFixed(1);
  return Number(text) === 0 ? '0%' : `${n > 0 ? '+' : '−'}${text}%`;
}

/** Token and Bitcoin rebased to 100 at the first candle, over the last `maxDays` of daily candles. */
export function rebasedSeries(
  tokenCandles: [number, number, ...number[]][],
  btcPrices: [number, number][],
  maxDays = 30,
): { days: number; token: number[]; btc: number[] } | null {
  const sorted = [...tokenCandles].sort((a, b) => a[0] - b[0]);
  const last = sorted[sorted.length - 1];
  const kept = last ? sorted.filter((c) => c[0] >= last[0] - maxDays * DAY_SEC) : [];
  if (kept.length < 2 || btcPrices.length === 0) return null;
  const btcAt = (sec: number) => btcPrices.reduce((best, p) => (Math.abs(p[0] - sec * 1000) < Math.abs(best[0] - sec * 1000) ? p : best))[1];
  const round = (x: number) => Math.round(x * 100) / 100;
  const t0 = kept[0][4] as number;
  const b0 = btcAt(kept[0][0]);
  return {
    days: Math.round((last[0] - kept[0][0]) / DAY_SEC),
    token: kept.map((c) => round(((c[4] as number) / t0) * 100)),
    btc: kept.map((c) => round((btcAt(c[0]) / b0) * 100)),
  };
}
