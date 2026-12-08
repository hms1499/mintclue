import Link from 'next/link';
import { AddressCheck } from '@/components/AddressCheck';
import { DisclosureSummary } from '@/components/DisclosureSummary';
import { Examples } from '@/components/Examples';
import { LISTED_CAVEAT } from '@/components/ChoiceList';
import { HomeComparison } from '@/components/HomeComparison';
import { ArrowRightIcon } from '@/components/icons';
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
const BONK_LISTED = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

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
      <main className="sl-home">
        <section className="sl-hero" aria-labelledby="home-title">
          <div className="sl-hero-text">
            <h1 id="home-title">See what a token <span>really is.</span></h1>
            <p className="sl-lede">Paste a Solana address, ticker or link. See which token it is and what its issuer can still do.</p>
            <div className="sl-hero-search">
              <SearchField size="lg" />
              <Examples><Link className="sl-chip" href={`/t/${BONK_EXAMPLE}`}>Compare two BONK addresses</Link></Examples>
            </div>
          </div>
        </section>

        <section className="sl-section sl-home-proof" aria-labelledby="home-proof-title">
          <div className="sl-home-proof-copy">
            <h2 className="sl-h2" id="home-proof-title">Same ticker.<br /><span>Different token.</span></h2>
            <p>Anyone can reuse a ticker. Compare the full address to check which Solana token you were sent.</p>
            <Link className="sl-linkbtn" href={`/t/${BONK_EXAMPLE}`}>Open the BONK example report<ArrowRightIcon /></Link>
          </div>
          <HomeComparison>
            <AddressCheck address={BONK_EXAMPLE} listedMint={BONK_LISTED} listedName="Bonk" ticker="BONK" example />
          </HomeComparison>
        </section>

        {feed && (feed.newPoolTokens > 0 || feed.trendingTotal > 0) && (
          <section className="sl-section sl-home-explore" aria-labelledby="home-explore-title">
            <div className="sl-home-section-heading">
              <h2 className="sl-h2" id="home-explore-title">Explore Solana pools</h2>
              <p className="sl-source">CoinGecko snapshot · {utc(feed.fetchedAt)}{feed.stale ? ' (cached)' : ''}</p>
            </div>
            <p className="sl-livestats">
              {feed.newPoolTokens > 0 && <><strong>{feed.newPoolTokens}</strong> distinct {feed.newPoolTokens === 1 ? 'token' : 'tokens'} in the sample of new Solana pools. </>}
              {feed.trendingTotal > 0 && <><strong>{feed.unlistedTrending} of {feed.trendingTotal}</strong> sampled trending pools have a base token without a CoinGecko listing. </>}
            </p>
            <div className="sl-home-pools" data-paired={!!feed.repeated && feed.trending.length > 0 || undefined}>
              {feed.trending.length > 0 && (
                <div className="sl-panel">
                  <div className="sl-panel-head"><h3>Trending pools</h3><span className="sl-caveat">24h · CoinGecko</span></div>
                  <ul className="sl-list">
                    {feed.trending.map((r, i) => (
                      <li key={`${r.address}-${i}`}>
                        <Link className="sl-trend-row" href={`/t/${r.address}`}>
                          <span className="sl-logo" aria-hidden>{tokenInitial(r.symbol || r.name)}</span>
                          <span className="sl-trend-name">
                            <strong>{r.name}</strong> {r.name !== r.symbol && <span className="sl-muted">{r.symbol}</span>}
                            <small>{r.listed ? 'Listed on CoinGecko' : 'Not listed'}</small>
                          </span>
                          <span className="sl-trend-figures sl-num">
                            {r.change24h !== null ? pct(r.change24h) : '—'}
                            {r.reserveUsd !== null && <small>{formatUsd(r.reserveUsd)} pool</small>}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="sl-caveat sl-panel-foot">{LISTED_CAVEAT}</p>
                </div>
              )}
              {feed.repeated && (
                <div className="sl-samename-map">
                  <h3>New pools sharing a token name</h3>
                  <p><strong>{feed.repeated.name}</strong> appears on {feed.repeated.tokens.length} different token addresses in the CoinGecko sample.</p>
                  <ul className="sl-samename-list">
                    {feed.repeated.tokens.slice(0, 5).map((t) => (
                      <li key={t.address}>
                        <Link href={`/t/${t.address}`}>
                          <span className="sl-mono">{shortAddr(t.address)}</span>
                          <span className="sl-muted">{t.createdAt !== null ? utc(t.createdAt, true) : '—'}</span>
                          <span className="sl-muted">{t.reserveUsd !== null ? formatUsd(t.reserveUsd) : '—'}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="sl-source">Pool creation time and size · CoinGecko</p>
                </div>
              )}
            </div>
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
            <details key={q} open={i === 0}><DisclosureSummary>{q}</DisclosureSummary><p className="sl-muted">{a}</p></details>
          ))}
        </section>
      </main>
    </Shell>
  );
}
