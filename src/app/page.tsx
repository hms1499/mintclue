import Link from 'next/link';
import { Attribution } from '@/components/Attribution';
import { Examples } from '@/components/Examples';
import { SearchField } from '@/components/SearchField';

const CHECKS: [string, string][] = [
  ['Is it the listed token, or one using its name?', 'CoinGecko'],
  ['Can its creator print more, freeze yours, or take them back?', 'Solana'],
  ['Is there enough money in its pools to sell?', 'CoinGecko'],
  ['How did it do compared with holding Bitcoin?', 'CoinGecko'],
];

export default function Home() {
  return (
    <div className="sl-page">
      <header className="sl-topbar"><Link className="sl-brand" href="/">Second Look</Link></header>
      <main className="sl-home">
        <h1>Got sent a token? Take a second look.</h1>
        <p className="sl-lede">
          Paste what someone sent you — an address, a ticker or a link. You&apos;ll see whether it&apos;s the token you think it is, what its creator can still do, and how it did next to Bitcoin.
        </p>
        <SearchField size="lg" />
        <Examples />
        <section className="sl-panel">
          <div className="sl-panel-head"><h2>What gets checked</h2><span className="sl-caveat">Read straight from CoinGecko and Solana</span></div>
          <ul className="sl-list">
            {CHECKS.map(([q, src]) => (
              <li key={q}><div className="sl-item" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}><strong>{q}</strong><small>{src}</small></div></li>
            ))}
          </ul>
        </section>
        <Attribution />
      </main>
    </div>
  );
}
