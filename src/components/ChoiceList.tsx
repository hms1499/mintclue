import Link from 'next/link';
import { tokenInitial } from '@/lib/format';
import type { Choice } from '@/lib/types';
import { AddressMatch } from './AddressMatch';
import { DisclosureSummary } from './DisclosureSummary';
import { ChevronRightIcon } from './icons';

export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
/** Six and six: enough to compare against what a wallet or chat shows. */
const ends = (a: string) => `${a.slice(0, 6)}…${a.slice(-6)}`;
export const LISTED_CAVEAT = 'Listed means CoinGecko tracks it, not that it is safe.';
const SHOWN_LISTED = 3;

function Row({ c, query }: { c: Choice; query: string }) {
  return (
    <li>
      <Link className="sl-item" href={`/t/${c.mint}?q=${encodeURIComponent(query)}`} aria-label={`${c.name} (${c.symbol}), ${c.mint}`}>
        {c.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- CoinGecko CDN thumbnails as-is
          <img className="sl-logo" src={c.imageUrl} alt="" width={36} height={36} />
        ) : <span className="sl-logo" aria-hidden>{tokenInitial(c.symbol || c.name)}</span>}
        <span>
          <strong>{c.name}</strong>
          <small>{c.symbol}{c.rank ? `, rank ${c.rank} on CoinGecko` : ''}</small>
          <span className="sl-choice-address sl-choice-address-under" aria-hidden>{ends(c.mint)}</span>
        </span>
        <span className="sl-item-end sl-choice-end"><span className="sl-choice-address sl-choice-address-end" aria-hidden>{ends(c.mint)}</span><ChevronRightIcon /></span>
      </Link>
    </li>
  );
}

export function ChoiceList({ query, listed, unlisted }: { query: string; listed: Choice[]; unlisted: Choice[] }) {
  return (
    <>
      <AddressMatch choices={[...listed, ...unlisted]} query={query} />
      <section className="sl-panel">
        {listed.length > 0 && (
          <>
            <div className="sl-panel-head"><h2>Listed on CoinGecko</h2><span className="sl-caveat">{LISTED_CAVEAT}</span></div>
            <ul className="sl-list">{listed.slice(0, SHOWN_LISTED).map((c) => <Row key={c.mint} c={c} query={query} />)}</ul>
            {listed.length > SHOWN_LISTED && (
              <details className="sl-details">
                <DisclosureSummary>{listed.length - SHOWN_LISTED} more listed</DisclosureSummary>
                <ul className="sl-list">{listed.slice(SHOWN_LISTED).map((c) => <Row key={c.mint} c={c} query={query} />)}</ul>
              </details>
            )}
          </>
        )}
        {unlisted.length > 0 && (
          <details className="sl-details" open={listed.length === 0}>
            <DisclosureSummary>{unlisted.length} other {unlisted.length === 1 ? 'token' : 'tokens'} named {query}, not listed on CoinGecko</DisclosureSummary>
            <ul className="sl-list">{unlisted.map((c) => <Row key={c.mint} c={c} query={query} />)}</ul>
          </details>
        )}
      </section>
    </>
  );
}
