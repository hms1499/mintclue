import Link from 'next/link';
import { Examples } from '@/components/Examples';
import { LISTED_CAVEAT } from '@/components/ChoiceList';
import { SearchField } from '@/components/SearchField';
import { Shell } from '@/components/Shell';
import { formatUsd, tokenInitial } from '@/lib/format';
import { getHomeFeed } from '@/lib/home';
import { pct } from '@/lib/whatif';

// Live context refreshes at most every 5 minutes; two CoinGecko calls per refresh.
export const revalidate = 300;

const utc = (ms: number, seconds = false) => `${new Date(ms).toISOString().slice(11, seconds ? 19 : 16)} UTC`;
const shortAddr = (a: string) => `${a.slice(0, 6)}…${a.slice(-6)}`;
const BONK_EXAMPLE = 'BonkUg9t46HnxF4erZzmnB4Ae6oEcDS4V66zqUoUhwWY';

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
  ['What does OK cover?', 'OK means the completed checks did not find a warning. Check incomplete means some of the data needed for a verdict is missing.'],
  ['When can I compare two addresses?', 'We compare the full addresses when a different token with the exact same ticker has a Solana address listed on CoinGecko.'],
  ['Which chains does it check?', 'Solana only. Paste an Ethereum or Bitcoin address and it tells you so, and points to a Solana version if one is listed.'],
];

export default async function Home() {
  const feed = await getHomeFeed();

  return (
    <Shell search={false}>
      <main>
        <section className="sl-hero">
          <div className="sl-hero-text">
            <h1>See what a token really is <span>before you trust it</span></h1>
            <p className="sl-lede">Paste any Solana token, ticker or link someone sent you. Second Look reads CoinGecko and Solana and tells you, in plain words, what you are dealing with.</p>
            <SearchField size="lg" />
            <Examples><Link className="sl-chip" href={`/t/${BONK_EXAMPLE}`}>Compare two BONK addresses</Link></Examples>
          </div>

          {feed?.repeated && (
            <div className="sl-samename-map">
              <h2>Same name, different token</h2>
              <p>CoinGecko’s sample of recent pools includes {feed.repeated.tokens.length} different tokens named <strong>{feed.repeated.name}</strong>. Check the address to tell them apart.</p>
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
              <p className="sl-source">Pool creation time and size · CoinGecko new pools</p>
            </div>
          )}
        </section>

        {feed && (feed.newPoolTokens > 0 || feed.trendingTotal > 0) && (
          <section className="sl-searchcard" aria-label="Recent Solana pools">
            <p className="sl-livestats">
              {feed.newPoolTokens > 0 && <><strong>{feed.newPoolTokens}</strong> distinct {feed.newPoolTokens === 1 ? 'token' : 'tokens'} in the sample of new Solana pools. </>}
              {feed.trendingTotal > 0 && <><strong>{feed.unlistedTrending} of {feed.trendingTotal}</strong> sampled trending pools have a base token without a CoinGecko listing. </>}
              <span className="sl-muted">CoinGecko snapshot, {utc(feed.fetchedAt)}{feed.stale ? ' (cached)' : ''}.</span>
            </p>
            {feed.trending.length > 0 && (
              <div className="sl-panel">
                <div className="sl-panel-head"><h2>Trending Solana pools</h2><span className="sl-caveat">24h, from CoinGecko</span></div>
                <ul className="sl-list">
                  {feed.trending.map((r) => (
                    <li key={r.address}>
                      <Link className="sl-trend-row" href={`/t/${r.address}`}>
                        <span className="sl-logo" aria-hidden>{tokenInitial(r.symbol || r.name)}</span>
                        <span className="sl-trend-name"><strong>{r.name}</strong> <span className="sl-muted">{r.symbol}</span><small>{r.listed ? 'Listed on CoinGecko' : 'Not listed'}</small></span>
                        <span className="sl-muted">{r.listed ? 'Listed on CoinGecko' : 'Not listed'}</span>
                        <span className="sl-num">{r.change24h !== null ? pct(r.change24h) : '—'}</span>
                        <span className="sl-num sl-muted">{r.reserveUsd !== null ? `${formatUsd(r.reserveUsd)} pool` : ''}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="sl-caveat sl-panel-foot">{LISTED_CAVEAT} Price moves are shown, never recommended.</p>
              </div>
            )}
          </section>
        )}

        <section id="how" className="sl-section">
          <h2 className="sl-h2">How a check works</h2>
          <ol className="sl-steps">
            {STEPS.map(([title, body], i) => (
              <li key={title}><span className="sl-step-n">{String(i + 1).padStart(2, '0')}</span><strong>{title}</strong><span className="sl-muted">{body}</span></li>
            ))}
          </ol>
        </section>

        <section id="faq" className="sl-section sl-faq">
          <h2 className="sl-h2">Questions</h2>
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0}><summary>{q}</summary><p className="sl-muted">{a}</p></details>
          ))}
        </section>
      </main>
    </Shell>
  );
}
