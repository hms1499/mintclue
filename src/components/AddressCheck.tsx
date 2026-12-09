import Link from 'next/link';
import { addressDiff } from '@/lib/address';
import { ArrowRightIcon } from './icons';

const ENDS = 4;

/** One address on a ruled line. `rings` are the [start, end) ranges to underline. */
function Serial({ label, value, rings, pasted }: { label: string; value: string; rings: [number, number][]; pasted: boolean }) {
  const parts: { text: string; ring: boolean }[] = [];
  let at = 0;
  for (const [a, b] of rings) {
    if (a > at) parts.push({ text: value.slice(at, a), ring: false });
    parts.push({ text: value.slice(a, b), ring: true });
    at = b;
  }
  if (at < value.length) parts.push({ text: value.slice(at), ring: false });
  return (
    <div className="sl-serial" data-pasted={pasted || undefined}>
      <div className="sl-address-label">{label}</div>
      <div className="sl-address-full">
        {parts.map((p, i) => (p.ring ? <span key={i} className="sl-address-diff">{p.text}</span> : p.text))}
      </div>
    </div>
  );
}

/** The lookalike check: the pasted address under the listed token's, differences underlined. */
export function AddressCheck({ address, listedMint, listedName, ticker, example = false, query }: {
  address: string;
  listedMint: string;
  listedName: string;
  ticker: string;
  example?: boolean;
  /** Set when the comparison comes from a search rather than a shared ticker. */
  query?: string;
}) {
  const d = addressDiff(address, listedMint);
  const endsMatch = d.prefix >= ENDS && d.suffix >= ENDS;
  // Ends match: mark the run that differs. Ends differ: mark the ends on both, the part wallets show.
  const ends = (v: string): [number, number][] => [[0, ENDS], [v.length - ENDS, v.length]];
  const Heading = example ? 'h3' : 'h2';
  const headingId = example ? 'address-example' : 'address-comparison';
  return (
    <section className="sl-address-check" aria-labelledby={headingId}>
      <Heading id={headingId}>{example ? `${ticker} address example` : query ? `Looking for ${listedName}?` : `Compare the full ${ticker} addresses`}</Heading>
      <Serial label={`${listedName} on CoinGecko`} value={listedMint} rings={endsMatch ? [] : ends(listedMint)} pasted={false} />
      <Serial label={example ? `Another token with the ${ticker} ticker` : 'You opened'} value={address} rings={endsMatch ? [[d.prefix, address.length - d.suffix]] : ends(address)} pasted />
      {!example && (
        <>
          <p>
            {query && `You searched “${query}”. ${listedName} on CoinGecko has a different address. `}
            {endsMatch
              ? `Both addresses share the first ${d.prefix} and last ${d.suffix} characters. The underlined middle shows where they differ.`
              : query ? 'Compare the underlined ends to tell them apart.' : 'The same ticker belongs to two different token addresses. Compare the underlined ends to tell them apart.'}
          </p>
          <div><Link className="sl-btn sl-btn-quiet" href={`/t/${listedMint}`}>Open the listed token<ArrowRightIcon /></Link></div>
        </>
      )}
    </section>
  );
}
