'use client';
import { useState } from 'react';
import type { VsBtc } from '@/lib/whatif';
import { niceAmount, periodsToShow } from '@/lib/whatif';
import { formatMoney, useCurrency } from './currency';

type Period = 1 | 7 | 30;
const pct = (n: number) => {
  const a = Math.abs(n);
  const text = a >= 10 ? a.toFixed(0) : a.toFixed(1);
  return Number(text) === 0 ? '0%' : `${n > 0 ? '+' : '−'}${text}%`;
};

// Bar from the centre line: half the track is ±100%, clipped.
function Track({ value }: { value: number }) {
  const w = Math.min(Math.abs(value), 100) / 2;
  return (
    <div className="tc-compare-track" aria-hidden>
      <i style={{ left: `${value < 0 ? 50 - w : 50}%`, width: `${Math.max(w, 1)}%` }} />
    </div>
  );
}

export function BtcCompare({ data, fx }: { data: Record<Period, VsBtc | null>; fx: Record<string, number> | null }) {
  const periods = periodsToShow(data);
  const [period, setPeriod] = useState<Period>(periods.includes(7) ? 7 : periods[0]);
  const cur = useCurrency();
  const r = data[period];
  if (!r) return null;
  const curOk = cur === 'usd' || !!fx?.[cur];
  const rate = curOk && cur !== 'usd' ? fx![cur] : 1;
  const start = curOk ? niceAmount(rate) : 100;
  const unit = curOk ? cur : 'usd';
  const money = (usd: number) => formatMoney(usd, unit, fx);
  const startUsd = start / rate;
  const days = r.actualDays === 1 ? '1 day' : `${r.actualDays} days`;

  return (
    <article className="tc-fact tc-compare">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h3>Compared with holding Bitcoin</h3>
        <div className="tc-seg" role="group" aria-label="Period">
          {periods.map((d) => (
            <button key={d} type="button" aria-pressed={d === period} onClick={() => setPeriod(d)}>
              {d === 1 ? '1 day' : `${d} days`}
            </button>
          ))}
        </div>
      </div>
      <div className="tc-compare-row"><span>This token</span><Track value={r.tokenPct} /><span className="tc-compare-val">{pct(r.tokenPct)}</span></div>
      <div className="tc-compare-row"><span>Bitcoin</span><Track value={r.btcPct} /><span className="tc-compare-val">{pct(r.btcPct)}</span></div>
      <p>
        {money(startUsd)} put in {days} ago would now be {money(startUsd * (1 + r.tokenPct / 100))}. In Bitcoin: {money(startUsd * (1 + r.btcPct / 100))}.
      </p>
      <p className="tc-source">
        From CoinGecko price history. {r.actualDays < period ? `Its price history only covers ${days}. ` : ''}Returns measured in USD. Past moves don&apos;t predict future ones.
      </p>
    </article>
  );
}
