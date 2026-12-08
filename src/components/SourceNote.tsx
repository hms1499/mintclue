import type { SourceRef } from '@/lib/types';

const time = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' });

/** "From CoinGecko, 12:03 UTC" — every displayed number ends with one of these. */
export function SourceNote({ sources, extra }: { sources: (SourceRef | undefined)[]; extra?: string }) {
  const present = sources.filter((s): s is SourceRef => !!s);
  if (!present.length) return extra ? <p className="sl-source">{extra}</p> : null;
  const details = [...new Set(present.map((s) => `${s.label}, ${time.format(s.fetchedAt)} UTC${s.stale ? ' (cached)' : ''}`))];
  return (
    <p className="sl-source" title={present.map((s) => s.path).join(', ')}>
      {details.join(' · ')}.{extra ? ` ${extra}` : ''}
    </p>
  );
}
