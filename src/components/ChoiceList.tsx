import Link from 'next/link';
import type { Choice } from '@/lib/types';

export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
export const LISTED_CAVEAT = 'Listed means CoinGecko tracks it — not that it is safe.';

function Row({ c }: { c: Choice }) {
  return (
    <li>
      <Link className="tc-choice" href={`/t/${c.mint}`} aria-label={`${c.name} (${c.symbol}), ${c.mint}`}>
        <span className="tc-logo" aria-hidden>{(c.symbol || c.name || '?').charAt(0).toUpperCase()}</span>
        <span>
          <strong>{c.name}</strong>
          <small>{c.symbol}{c.rank ? ` · rank ${c.rank}` : ''}</small>
        </span>
        <span className="tc-chip tc-chip-address">{short(c.mint)}</span>
      </Link>
    </li>
  );
}

export function ChoiceList({ query, listed, unlisted }: { query: string; listed: Choice[]; unlisted: Choice[] }) {
  return (
    <div>
      {listed.length > 0 && (
        <>
          <p className="tc-group-label">Listed on CoinGecko</p>
          <p className="tc-caveat">{LISTED_CAVEAT}</p>
          <ul className="tc-choices" style={{ marginTop: 8 }}>{listed.map((c) => <Row key={c.mint} c={c} />)}</ul>
        </>
      )}
      {unlisted.length > 0 && (
        <details className="tc-details" style={{ marginTop: 16 }} open={listed.length === 0}>
          <summary>
            {unlisted.length} other {unlisted.length === 1 ? 'token' : 'tokens'} named {query} — not listed on CoinGecko
          </summary>
          <ul className="tc-choices">{unlisted.map((c) => <Row key={c.mint} c={c} />)}</ul>
        </details>
      )}
    </div>
  );
}
