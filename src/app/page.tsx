import Link from 'next/link';
import { AddressCheck } from '@/components/AddressCheck';
import { DisclosureSummary } from '@/components/DisclosureSummary';
import { ChipLogo, Examples } from '@/components/Examples';
import { HomeComparison } from '@/components/HomeComparison';
import { ArrowRightIcon, CautionSolid, OkSolid, WarningSolid } from '@/components/icons';
import { VerdictBadge } from '@/components/VerdictBadge';
import { SearchField } from '@/components/SearchField';
import { Shell } from '@/components/Shell';
import { TokenStrip } from '@/components/TokenStrip';
import { formatUsd } from '@/lib/format';
import { getHomeFeed, getHomeLogos, LOGO_IDS, spanText } from '@/lib/home';
import type { PoolRow } from '@/lib/types';

// Live context refreshes at most every 5 minutes; three CoinGecko calls per refresh (logos are cached an hour).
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
  const [feed, logos] = await Promise.all([getHomeFeed(), getHomeLogos()]);
  const statementLogos = LOGO_IDS.map((id) => logos[id]).filter((u): u is string => !!u).slice(0, 4);

  return (
    <Shell search={false}>
      <main className="sl-home">
        <section className="sl-hero" aria-labelledby="home-title">
          <div className="sl-hero-text">
            <h1 id="home-title">See what a token <span>really is.</span></h1>
            <p className="sl-lede">Paste a Solana address, ticker or link. See which token it is and what its issuer can still do.</p>
            <div className="sl-hero-search">
              <SearchField size="lg" />
              <Examples logos={logos}><Link className="sl-chip" href={`/t/${BONK_EXAMPLE}`}><ChipLogo src={logos.bonk} />BONK lookalike</Link></Examples>
            </div>
          </div>

          <p className="sl-statement">
            <strong>Check any Solana token</strong>
            {statementLogos.length > 0 && (
              <span className="sl-cluster" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko CDN images as-is */}
                {statementLogos.map((src) => <img key={src} src={src} alt="" width={44} height={44} />)}
              </span>
            )}{' '}
            and get a plain answer
            <span className="sl-cluster sl-cluster-verdicts" aria-hidden>
              <i data-level="ok"><OkSolid /></i><i data-level="caution"><CautionSolid /></i><i data-level="warning"><WarningSolid /></i>
            </span>{' '}
            before you trust it.
          </p>
        </section>

        <section id="how" className="sl-section" aria-labelledby="home-can-title">
          <h2 className="sl-h2" id="home-can-title">With MintClue you can</h2>
          <div className="sl-bento">
            <Link className="sl-bento-card" href={`/t/${BONK_EXAMPLE}`}>
              <h3>Check any token</h3>
              <p>Paste an address, a ticker or a link. Get No red flags found, Caution or Warning, and the reason in one sentence.</p>
              <span className="sl-bento-sample" aria-hidden>
                <VerdictBadge level="warning" />
                <span className="sl-bento-finding">This is not the Bonk listed on CoinGecko.</span>
                <span className="sl-source">CoinGecko search and coin list.</span>
              </span>
            </Link>
            <div className="sl-bento-card">
              <h3>Scan a wallet</h3>
              <p>See the tokens you never bought and the ones named like a top coin. Read-only: nothing to connect.</p>
              <ul className="sl-bento-rows" aria-label="Example wallet flags">
                <li><span className="sl-logo" aria-hidden>D</span><span><strong>Dogecoin</strong><small>Named like a top coin, but a different token</small></span></li>
                <li><span className="sl-logo" aria-hidden>U</span><span><strong>Tether USD</strong><small>Unsolicited: a link or no value in its name</small></span></li>
              </ul>
            </div>
            <div className="sl-bento-card sl-bento-wide">
              <div className="sl-bento-copy">
                <h3>Catch a copied ticker</h3>
                <p>Anyone can reuse a ticker. When one is copied, the two full addresses sit one above the other, with the differences underlined.</p>
                <Link className="sl-linkbtn" href={`/t/${BONK_EXAMPLE}`}>Open the BONK example report<ArrowRightIcon /></Link>
              </div>
              <HomeComparison>
                <AddressCheck address={BONK_EXAMPLE} listedMint={BONK_LISTED} listedName="Bonk" ticker="BONK" example />
              </HomeComparison>
            </div>
          </div>
        </section>

        {feed && feed.strip.length > 0 && (
          <section className="sl-section sl-home-strip" aria-labelledby="home-strip-title">
            <div className="sl-home-section-heading">
              <h2 className="sl-h2" id="home-strip-title">On Solana right now</h2>
              <p className="sl-source">CoinGecko trending and new pools · {utc(feed.fetchedAt)}{feed.stale ? ' (cached)' : ''}</p>
            </div>
            <TokenStrip rows={feed.strip} />
          </section>
        )}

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
