import Link from 'next/link';
import { AddressCheck } from '@/components/AddressCheck';
import { DisclosureSummary } from '@/components/DisclosureSummary';
import { Examples } from '@/components/Examples';
import { HomeComparison } from '@/components/HomeComparison';
import { ArrowRightIcon, WarningIcon } from '@/components/icons';
import { SearchField } from '@/components/SearchField';
import { Shell } from '@/components/Shell';
import { formatUsd } from '@/lib/format';
import { getHomeFeed, spanText } from '@/lib/home';
import type { PoolRow } from '@/lib/types';

// Live context refreshes at most every 5 minutes; two CoinGecko calls per refresh.
export const revalidate = 300;

const utc = (ms: number, seconds = false) => `${new Date(ms).toISOString().slice(11, seconds ? 19 : 16)} UTC`;
const shortAddr = (a: string) => `${a.slice(0, 6)}…${a.slice(-6)}`;
const madeWithin = (tokens: PoolRow[]) => {
  const times = tokens.map((t) => t.createdAt).filter((t): t is number => t !== null);
  return times.length > 1 ? `Opened within ${spanText(Math.max(...times) - Math.min(...times))}. ` : '';
};
const BONK_EXAMPLE = 'BonkUg9t46HnxF4erZzmnB4Ae6oEcDS4V66zqUoUhwWY';
const BONK_LISTED = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

const FAQ: [string, string][] = [
  ['Is this financial advice?', 'No. It shows what a token is and what its creator can still do. It never tells you to buy or sell.'],
  ['What does “No red flags found” cover?', 'The completed checks found no warning. It is not a promise that a token is safe. “Check incomplete” means some data needed for a verdict is missing.'],
  ['Why does a token I know get Caution?', 'Caution means something is worth knowing, like a token still on its launch site. Open the result to see the exact reasons.'],
  ['When do you compare two addresses?', 'When another token uses the same ticker as one listed on CoinGecko, or when you searched a name and opened a token that is not the listed one.'],
  ['Which chains does it check?', 'Solana only. Paste an Ethereum or Bitcoin address and it tells you so. Search a coin by name to find a Solana version listed on CoinGecko.'],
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

        {feed?.repeated && (
          <section className="sl-section sl-home-live" aria-labelledby="home-live-title">
            <div className="sl-home-section-heading">
              <h2 className="sl-h2" id="home-live-title">
                {feed.repeated.tokens.length} new tokens named &ldquo;{feed.repeated.name}&rdquo;
                <span>{madeWithin(feed.repeated.tokens)}Each one is a different token at its own address.</span>
              </h2>
              <p className="sl-source">CoinGecko new pools · {utc(feed.fetchedAt)}{feed.stale ? ' (cached)' : ''}</p>
            </div>
            <div className="sl-samename-map">
              <ul className="sl-samename-list">
                {feed.repeated.tokens.slice(0, 8).map((t) => (
                  <li key={t.address}>
                    <Link href={`/t/${t.address}`} aria-label={`Check the token at ${t.address}`}>
                      <span className="sl-mono">{shortAddr(t.address)}</span>
                      <span className="sl-muted">{t.createdAt !== null ? `opened ${utc(t.createdAt, true)}` : '—'}</span>
                      <span className="sl-muted">{t.reserveUsd !== null ? `${formatUsd(t.reserveUsd)} pool` : '—'}</span>
                      <ArrowRightIcon />
                    </Link>
                  </li>
                ))}
              </ul>
              {feed.trendingTotal > 0 && (
                <p className="sl-livestats"><strong>{feed.unlistedTrending} of the {feed.trendingTotal}</strong> pools trending on CoinGecko right now trade a token CoinGecko does not list.</p>
              )}
            </div>
          </section>
        )}

        <section id="how" className="sl-section" aria-labelledby="how-title">
          <h2 className="sl-h2" id="how-title">How to read a result</h2>
          <div className="sl-how">
            <Link className="sl-note sl-how-sample" href={`/t/${BONK_EXAMPLE}`} aria-label="Open the BONK example report">
              <span className="sl-title">Bonk <span>BONK</span></span>
              <span><span className="sl-verdict" data-level="warning" data-size="lg"><WarningIcon />Warning</span></span>
              <span className="sl-finding">This is not the Bonk listed on CoinGecko.</span>
              <span className="sl-source">CoinGecko search and coin list.</span>
            </Link>
            <dl className="sl-how-keys">
              <div><dt>The verdict</dt><dd>No red flags found, Caution or Warning, always as a word and a shape. Fixed rules decide it, never AI.</dd></div>
              <div><dt>The finding</dt><dd>The one fact that matters most, in a sentence. The other reasons sit beside it.</dd></div>
              <div><dt>The source</dt><dd>Every fact says where it came from: CoinGecko for listing, pools and holders, the Solana network for what the creator can still do.</dd></div>
              <div><dt>What to paste</dt><dd>An address, a ticker like $TRUMP, or a pump.fun, Jupiter or DexScreener link. Referral codes in links are ignored.</dd></div>
            </dl>
          </div>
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
