'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { classifyInput } from '@/lib/input/classify';
import { AddressCheck } from './AddressCheck';

type Match = { mint: string; name: string; symbol: string };

/** The search or paste that led here, so people can confirm what is being judged. */
export function SearchContext({ mint }: { mint: string }) {
  const q = useSearchParams().get('q')?.trim();
  if (!q || q === mint) return null;
  const input = classifyInput(q);
  if (input.kind === 'text') {
    return <p className="sl-context">You searched &ldquo;{input.query}&rdquo;. <Link href={`/check?q=${encodeURIComponent(q)}`}>See all matches</Link></p>;
  }
  const host = /^(https?:\/\/)?[^/\s]+\.[a-z]{2,}\//i.test(q) ? URL.parse(/^https?:/i.test(q) ? q : `https://${q}`)?.hostname.replace(/^www\./, '') : null;
  return <p className="sl-context">{host ? `This is the token in the ${host} link you pasted.` : 'This is the token behind the address you pasted.'}</p>;
}

/** After a ticker search, an unlisted token is compared with the listed token the search most likely meant. */
export function QueryComparison({ mint }: { mint: string }) {
  const q = useSearchParams().get('q')?.trim() ?? '';
  const [match, setMatch] = useState<Match | null>(null);
  useEffect(() => {
    if (classifyInput(q).kind !== 'text') return;
    let live = true;
    fetch(`/api/compare?mint=${mint}&q=${encodeURIComponent(q)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { match?: Match | null } | null) => { if (live && d?.match) setMatch(d.match); })
      .catch(() => {});
    return () => { live = false; };
  }, [mint, q]);
  if (!match) return null;
  return <AddressCheck address={mint} listedMint={match.mint} listedName={match.name} ticker={match.symbol} query={classifyInput(q).kind === 'text' ? q.replace(/^\$/, '') : undefined} />;
}
