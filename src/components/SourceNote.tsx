import type { SourceRef } from '@/lib/types';

const time = (ms: number) => new Date(ms).toISOString().slice(11, 16);

/** "From CoinGecko, 12:03 UTC" — every displayed number ends with one of these. */
export function SourceNote({ sources, extra }: { sources: (SourceRef | undefined)[]; extra?: string }) {
  const present = sources.filter((s): s is SourceRef => !!s);
  if (!present.length) return extra ? <p className="sl-source">{extra}</p> : null;
  const names = [...new Set(present.map((s) => (s.label.startsWith('Solana') ? 'Solana' : 'CoinGecko')))].join(' and ');
  const latest = Math.max(...present.map((s) => s.fetchedAt));
  return (
    <p className="sl-source" title={present.map((s) => s.path).join(', ')}>
      From {names}, {time(latest)} UTC.{extra ? ` ${extra}` : ''}
    </p>
  );
}
