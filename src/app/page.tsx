import Link from 'next/link';
import { Attribution } from '@/components/Attribution';
import { LISTED_CAVEAT } from '@/components/ChoiceList';
import { SearchField } from '@/components/SearchField';
import { formatUsd } from '@/lib/format';
import { getHomeFeed } from '@/lib/home';
import { pct } from '@/lib/whatif';

// Live context refreshes at most every 5 minutes; two CoinGecko calls per refresh.
export const revalidate = 300;

const utc = (ms: number, seconds = false) => `${new Date(ms).toISOString().slice(11, seconds ? 19 : 16)} UTC`;
const shortAddr = (a: string) => `${a.slice(0, 6)}…${a.slice(-6)}`;

const STEPS: [string, string][] = [
  ['Paste what you got', 'An address, a ticker like $TRUMP, or a pump.fun, Jupiter or DexScreener link. Referral codes in links are ignored.'],
  ['We find the exact token', 'If several share the name, you pick. Listed tokens come first, and we never pick for you.'],
  ['We read two sources', 'CoinGecko for listing, pools, holders and price. Solana itself for what the creator can still do.'],
  ['You get a plain answer', 'OK, Caution or Warning, with the reasons and the numbers behind them.'],
];

const FAQ: [string, string][] = [
  ['Is this financial advice?', 'No. It shows what a token is and what its creator can still do. It never tells you to buy or sell.'],
  ['Where does the data come from?', 'Market, pool and holder data from the CoinGecko API. Creator powers from Solana itself. Every number on a result says where it came from and when.'],
  ['Why does a token I know get Caution?', 'Caution means something is worth knowing, like a token still in its launch phase. Open the result to see the exact reasons.'],
  ['Does OK mean it is safe to buy?', 'No. OK means none of our checks found a problem. Prices can still fall.'],
  ['Which chains does it check?', 'Solana only. Paste an Ethereum or Bitcoin address and it tells you so, and points to a Solana version if one is listed.'],
];

export default async function Home() {
  const feed = await getHomeFeed();

  return (
    <div className="sl-page">
      <header className="sl-topbar">
        <Link className="sl-brand" href="/">Second Look</Link>
        <nav aria-label="Main" className="sl-nav">
          <a href="#how">How it works</a>
          <a href="#faq">Questions</a>
        </nav>
      </header>

      <main>
        <section className="sl-hero">
          <h1>See what a token really is before you trust it</h1>
          <p className="sl-lede">Paste any Solana token, ticker or link someone sent you. Second Look reads CoinGecko and Solana and tells you, in plain words, what you are dealing with.</p>
          {feed && (
            <>
              <dl className="sl-livestats">
                <div><dt>new Solana tokens in {feed.stats.minutes} {feed.stats.minutes === 1 ? 'minute' : 'minutes'}</dt><dd>{feed.stats.count}</dd></div>
                {feed.repeated && <div><dt>of them named {feed.repeated.name}, each a different token</dt><dd>{feed.repeated.tokens.length}</dd></div>}
                <div><dt>trending tokens not listed on CoinGecko</dt><dd>{feed.unlistedTrending} of {feed.trendingTotal}</dd></div>
              </dl>
              <p className="sl-source">Live from CoinGecko, {utc(feed.fetchedAt)}</p>
            </>
          )}
        </section>

        <section className="sl-searchcard" aria-label="Check a token">
          <SearchField size="lg" />
          {feed && feed.trending.length > 0 && (
            <div className="sl-panel">
              <div className="sl-panel-head"><h2>Trending on Solana right now</h2><span className="sl-caveat">24h, from CoinGecko</span></div>
              <ul className="sl-list">
                {feed.trending.map((r) => (
                  <li key={r.address}>
                    <Link className="sl-trend-row" href={`/t/${r.address}`}>
                      <span className="sl-logo" aria-hidden>{(r.symbol || r.name).charAt(0).toUpperCase()}</span>
                      <span className="sl-trend-name"><strong>{r.name}</strong> <span className="sl-muted">{r.symbol}</span></span>
                      <span className="sl-muted">{r.listed ? 'Listed on CoinGecko' : 'Not listed'}</span>
                      <span className="sl-num">{r.change24h !== null ? pct(r.change24h) : '—'}</span>
                      <span className="sl-num sl-muted">{r.reserveUsd !== null ? `${formatUsd(r.reserveUsd)} pool` : ''}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="sl-source" style={{ padding: '10px 16px', borderTop: '1px solid var(--line)' }}>{LISTED_CAVEAT} Price moves are shown, never recommended.</p>
            </div>
          )}
        </section>

        {feed?.repeated && (
          <section className="sl-band">
            <div className="sl-samename">
              <div className="sl-samename-text">
                <h2 className="sl-h2">Same name, different token</h2>
                <p className="sl-lede">Anyone can launch a token with any name. Just now, {feed.repeated.tokens.length} different tokens called {feed.repeated.name} went live within minutes of each other. A name tells you nothing. The address does.</p>
                <p>Second Look shows you which one CoinGecko lists, and lines the addresses up so a copy can&apos;t hide behind matching first and last characters.</p>
              </div>
              <div className="sl-samename-map">
                <div className="sl-samename-name"><span>One name</span><strong>{feed.repeated.name}</strong></div>
                <ul className="sl-samename-list">
                  {feed.repeated.tokens.slice(0, 5).map((t) => (
                    <li key={t.address}>
                      <Link href={`/t/${t.address}`}>
                        <span className="sl-mono">{shortAddr(t.address)}</span>
                        <span className="sl-muted">{t.createdAt !== null ? utc(t.createdAt, true) : ''}</span>
                        <span className="sl-muted">{t.reserveUsd !== null ? formatUsd(t.reserveUsd) : ''}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="sl-source">Launch time and pool size, from CoinGecko new pools</p>
              </div>
            </div>
          </section>
        )}

        <section id="how" className="sl-section">
          <h2 className="sl-h2">How a check works</h2>
          <ol className="sl-steps">
            {STEPS.map(([title, body], i) => (
              <li key={title}><span className="sl-step-n">{i + 1}</span><strong>{title}</strong><span className="sl-muted">{body}</span></li>
            ))}
          </ol>
        </section>

        <section className="sl-promises" aria-label="What it never does">
          <div><strong>No wallet connection</strong><span className="sl-muted">It never asks you to connect or sign anything.</span></div>
          <div><strong>No trading</strong><span className="sl-muted">No buy button, no swap, no referral links.</span></div>
          <div><strong>No sign-up</strong><span className="sl-muted">Every result has a plain link you can share.</span></div>
        </section>

        <section id="faq" className="sl-section sl-faq">
          <h2 className="sl-h2">Questions</h2>
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0}><summary>{q}</summary><p className="sl-muted">{a}</p></details>
          ))}
        </section>
      </main>

      <footer className="sl-sitefooter">
        <Attribution />
        <a href="https://github.com/hms1499/solana-second-look">Source on GitHub</a>
      </footer>
    </div>
  );
}
