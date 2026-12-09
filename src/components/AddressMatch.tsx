'use client';
import Link from 'next/link';
import { useId, useState } from 'react';
import type { Choice } from '@/lib/types';

/** Paste the address you were sent; we say which of the choices it is, so nobody compares characters by eye. */
export function AddressMatch({ choices, query }: { choices: Choice[]; query: string }) {
  const [value, setValue] = useState('');
  const id = useId();
  const pasted = value.trim();
  const hit = pasted ? choices.find((c) => c.mint === pasted) : undefined;
  return (
    <div className="sl-match">
      <label htmlFor={id}>Have the address you were sent? Paste it to find it here.</label>
      <input id={id} className="sl-match-input" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Token address" autoComplete="off" spellCheck={false} aria-describedby={`${id}-result`} />
      <p id={`${id}-result`} className="sl-match-result" role="status">
        {!pasted ? null : hit ? (
          <>It is <Link href={`/t/${hit.mint}?q=${encodeURIComponent(query)}`}>{hit.name} ({hit.symbol})</Link>, {hit.listed ? 'listed on CoinGecko' : 'not listed on CoinGecko'}.</>
        ) : (
          <>None of these tokens has that address. <Link href={`/check?q=${encodeURIComponent(pasted)}`}>Check that address</Link> instead.</>
        )}
      </p>
    </div>
  );
}
