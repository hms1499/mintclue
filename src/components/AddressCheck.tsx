import Link from 'next/link';
import { addressDiff } from '@/lib/address';

function Split({ value, prefix, suffix, highlight }: { value: string; prefix: number; suffix: number; highlight: boolean }) {
  const middle = value.slice(prefix, value.length - suffix);
  return (
    <div className="sl-address-full">
      <span className="sl-muted">{value.slice(0, prefix)}</span>
      <span className={highlight ? 'sl-address-diff' : undefined}>{middle}</span>
      <span className="sl-muted">{value.slice(value.length - suffix)}</span>
    </div>
  );
}

/** The lookalike check: the pasted address against the listed token's, differences marked. */
export function AddressCheck({ address, officialMint, officialName }: { address: string; officialMint: string; officialName: string }) {
  const d = addressDiff(address, officialMint);
  const differs = address.length - d.prefix - d.suffix;
  return (
    <section className="sl-address-check" aria-label="Compare the full address">
      <h2>Compare the full address</h2>
      <div className="sl-address-label">You opened</div>
      <Split value={address} prefix={d.prefix} suffix={d.suffix} highlight />
      <div className="sl-address-label">Listed {officialName}</div>
      <Split value={officialMint} prefix={d.prefix} suffix={d.suffix} highlight={false} />
      <p>
        {d.prefix >= 4 && d.suffix >= 4
          ? `The first ${d.prefix} and last ${d.suffix} characters match. The ${differs} in between don't. Wallets often show only the ends, which is how this trick works.`
          : 'The addresses are different, so this is a different token from the one CoinGecko lists.'}
      </p>
      <div><Link className="sl-btn sl-btn-quiet" href={`/t/${officialMint}`}>Open the listed one</Link></div>
    </section>
  );
}
