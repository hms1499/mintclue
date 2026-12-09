import type { SourceRef } from '@/lib/types';

const time = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' });
export const checkedTime = (ms: number) => `${time.format(ms)} UTC`;

/** "CoinGecko token data · Solana network": the source names; when and which endpoint sit in the hover title. */
export function SourceNote({ sources, extra }: { sources: (SourceRef | undefined)[]; extra?: string }) {
  const present = sources.filter((s): s is SourceRef => !!s);
  if (!present.length) return extra ? <p className="sl-source">{extra}</p> : null;
  // The page shows one "Checked" time; only data from an earlier check carries its own time here.
  const names = [...new Set(present.map((s) => (s.stale ? `${s.label} (from ${checkedTime(s.fetchedAt)})` : s.label)))];
  return (
    <p className="sl-source" title={present.map((s) => `${s.label}: ${s.path}, ${checkedTime(s.fetchedAt)}`).join('\n')}>
      {names.join(' · ')}.{extra ? ` ${extra}` : ''}
    </p>
  );
}
