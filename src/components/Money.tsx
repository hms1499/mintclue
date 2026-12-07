'use client';
import { formatMoney, useCurrency } from './currency';

export function Money({ usd, fx }: { usd: number; fx: Record<string, number> | null }) {
  return <>{formatMoney(usd, useCurrency(), fx)}</>;
}
