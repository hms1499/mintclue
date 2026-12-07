'use client';
import { niceAmount, pct } from '@/lib/whatif';
import { formatMoney, useCurrency } from './currency';

type Series = { days: number; token: number[]; btc: number[] };

const W = 560;
const H = 140;

function points(values: number[], lo: number, hi: number) {
  const span = hi - lo || 1;
  return values.map((v, i) => `${((i / (values.length - 1)) * W).toFixed(1)},${(H - ((v - lo) / span) * H).toFixed(1)}`).join(' ');
}

/** Token and Bitcoin rebased to 100: solid ink for the token, dashed grey for Bitcoin, no red or green. */
export function PriceChart({ series, symbol, fx }: { series: Series; symbol: string; fx: Record<string, number> | null }) {
  const cur = useCurrency();
  const all = [...series.token, ...series.btc];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const tokenPct = series.token[series.token.length - 1] - 100;
  const btcPct = series.btc[series.btc.length - 1] - 100;
  const rate = cur !== 'usd' && fx?.[cur] ? fx[cur] : 1;
  const unit = rate === 1 ? 'usd' : cur;
  const startUsd = niceAmount(rate) / rate;
  const money = (usd: number) => formatMoney(usd, unit, fx);
  const days = series.days === 1 ? '1 day' : `${series.days} days`;

  return (
    <div className="sl-chart">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="150" preserveAspectRatio="none" role="img" aria-label={`Over ${days}, ${symbol} ${pct(tokenPct)} and Bitcoin ${pct(btcPct)}`}>
        <polyline className="sl-chart-token" points={points(series.token, lo, hi)} vectorEffect="non-scaling-stroke" />
        <polyline className="sl-chart-btc" points={points(series.btc, lo, hi)} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="sl-chart-legend"><span>{symbol} {pct(tokenPct)}</span><span className="sl-muted">Bitcoin {pct(btcPct)} (dashed)</span></div>
      <p>{money(startUsd)} put in {days} ago would now be {money(startUsd * (1 + tokenPct / 100))}. In Bitcoin: {money(startUsd * (1 + btcPct / 100))}.</p>
      <p className="sl-source">From CoinGecko price history, in USD. Past moves don&apos;t predict future ones.</p>
    </div>
  );
}
