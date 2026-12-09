import Link from 'next/link';
import { tokenInitial } from '@/lib/format';
import type { Choice } from '@/lib/types';
import { DisclosureSummary } from './DisclosureSummary';
import { ChevronRightIcon } from './icons';

export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
export const LISTED_CAVEAT = 'Listed means CoinGecko tracks it, not that it is safe.';

function Row({ c, query }: { c: Choice; query: string }) {
  return (
    <li>
      <Link className="sl-item" href={`/t/${c.mint}?q=${encodeURIComponent(query)}`} aria-label={`${c.name} (${c.symbol}), ${c.mint}`}>
        <span className="sl-logo" aria-hidden>{tokenInitial(c.symbol || c.name)}</span>
        <span>
          <strong>{c.name}</strong>
          <small>{c.symbol}{c.rank ? `, rank ${c.rank}` : ''}</small>
        </span>
        <span className="sl-item-end sl-choice-end"><span className="sl-chip sl-chip-address">{short(c.mint)}</span><ChevronRightIcon /></span>
      </Link>
    </li>
  );
}

export function ChoiceList({ query, listed, unlisted }: { query: string; listed: Choice[]; unlisted: Choice[] }) {
  return (
    <section className="sl-panel">
      {listed.length > 0 && (
        <>
          <div className="sl-panel-head"><h2>Listed on CoinGecko</h2><span className="sl-caveat">{LISTED_CAVEAT}</span></div>
          <ul className="sl-list">{listed.map((c) => <Row key={c.mint} c={c} query={query} />)}</ul>
        </>
      )}
      {unlisted.length > 0 && (
        <details className="sl-details" open={listed.length === 0}>
          <DisclosureSummary>{unlisted.length} other {unlisted.length === 1 ? 'token' : 'tokens'} named {query}, not listed on CoinGecko</DisclosureSummary>
          <ul className="sl-list">{unlisted.map((c) => <Row key={c.mint} c={c} query={query} />)}</ul>
        </details>
      )}
    </section>
  );
}
