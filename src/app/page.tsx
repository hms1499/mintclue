import { Attribution } from '@/components/Attribution';
import { Examples } from '@/components/Examples';
import { SearchField } from '@/components/SearchField';

export default function Home() {
  return (
    <div className="tc-aura tc-page">
      <span className="tc-aura-third" />
      <header style={{ maxWidth: 640, margin: '0 auto', padding: '24px 16px 0' }}>
        <strong style={{ fontSize: 18, letterSpacing: '-0.01em' }}>Second Look</strong>
      </header>
      <main className="tc-home">
        <h1>Is this the real token?</h1>
        <p className="tc-lede">
          Paste what someone sent you — an address, a ticker or a link. You&apos;ll get a plain answer about what it is and what could go wrong.
        </p>
        <SearchField />
        <Examples />
        <div className="tc-grid" style={{ marginTop: 24 }}>
          <div className="tc-fact"><h3>Real or same-name?</h3><p>See whether it&apos;s the token CoinGecko lists, or another token using the same name.</p></div>
          <div className="tc-fact"><h3>What the creator can do</h3><p>Print more, freeze yours, take them back, charge a fee — read straight from Solana.</p></div>
        </div>
        <Attribution />
      </main>
    </div>
  );
}
