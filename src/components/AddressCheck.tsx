import Link from 'next/link';
import { addressDiff } from '@/lib/address';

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
export function AddressCheck({ address, officialMint, officialName }: { address: string; officialMint: string; officialName: string }) {
  const d = addressDiff(address, officialMint);
  const differs = address.length - d.prefix - d.suffix;
  const endsMatch = d.prefix >= ENDS && d.suffix >= ENDS;
  // Ends match: mark the run that differs. Ends differ: mark the ends on both, the part wallets show.
  const ends = (v: string): [number, number][] => [[0, ENDS], [v.length - ENDS, v.length]];
  return (
    <section className="sl-address-check" aria-label="Compare the full address">
      <h2>Compare the full address</h2>
      <Serial label={`Listed on CoinGecko: ${officialName}`} value={officialMint} rings={endsMatch ? [] : ends(officialMint)} pasted={false} />
      <Serial label="You opened" value={address} rings={endsMatch ? [[d.prefix, address.length - d.suffix]] : ends(address)} pasted />
      <p>
        {endsMatch
          ? `The first ${d.prefix} and last ${d.suffix} characters match. The ${differs} in between don't. Wallets often show only the ends, which is how this trick works.`
          : `The addresses differ, so this is a different token from ${officialName}, which CoinGecko lists under that ticker. Compare the underlined ends: that is what most wallets show.`}
      </p>
      <div><Link className="sl-btn sl-btn-quiet" href={`/t/${officialMint}`}>Open {officialName}</Link></div>
    </section>
  );
}
