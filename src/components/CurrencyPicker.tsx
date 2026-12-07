'use client';
import { setCurrency, useCurrency } from './currency';

const CURRENCIES = ['usd', 'eur', 'gbp', 'jpy', 'inr', 'idr', 'vnd', 'php', 'ngn', 'brl', 'try', 'krw', 'aud', 'cad', 'sgd', 'myr', 'thb'];

export function CurrencyPicker({ fx }: { fx: Record<string, number> | null }) {
  const cur = useCurrency();
  if (!fx) return null;
  return (
    <label className="tc-chips">
      <span className="tc-muted" style={{ fontSize: 14 }}>Show amounts in</span>
      <select className="tc-chip" value={cur} onChange={(e) => setCurrency(e.target.value)}>
        {CURRENCIES.filter((c) => fx[c]).map((c) => (
          <option key={c} value={c}>{c.toUpperCase()}</option>
        ))}
      </select>
    </label>
  );
}
