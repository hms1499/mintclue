'use client';
import { setCurrency, useCurrency } from './currency';

const CURRENCIES = ['usd', 'eur', 'gbp', 'jpy', 'inr', 'idr', 'vnd', 'php', 'ngn', 'brl', 'try', 'krw', 'aud', 'cad', 'sgd', 'myr', 'thb'];

export function CurrencyPicker({ fx }: { fx: Record<string, number> | null }) {
  const cur = useCurrency();
  if (!fx) return null;
  return (
    <label className="sl-chips">
      <span className="sl-muted" style={{ fontSize: 13 }}>Show amounts in</span>
      <select className="sl-chip" value={cur} onChange={(e) => setCurrency(e.target.value)}>
        {CURRENCIES.filter((c) => fx[c]).map((c) => (
          <option key={c} value={c}>{c.toUpperCase()}</option>
        ))}
      </select>
    </label>
  );
}
