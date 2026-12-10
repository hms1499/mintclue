import Link from 'next/link';
import { Suspense } from 'react';
import { ageText, formatUsd, shortText, tokenInitial } from '@/lib/format';
import type { TokenReport } from '@/lib/report';
import { LOCK_CHECK_MIN_POOL_DAYS, UNLOCKED_LIQUIDITY_PCT } from '@/lib/rules';
import { SUMMARIZED_NOTES } from '@/lib/summary';
import type { Reason, SourceRef, Tri } from '@/lib/types';
import { pct } from '@/lib/whatif';
import { AddressCheck } from './AddressCheck';
import { LISTED_CAVEAT, short } from './ChoiceList';
import { CopyButton } from './CopyButton';
import { CurrencyPicker } from './CurrencyPicker';
import { DisclosureSummary } from './DisclosureSummary';
import { ExternalLink } from './ExternalLink';
import { HelpfulVote } from './HelpfulVote';
import { HolderBar } from './HolderBar';
import { ActivityIcon, SEVERITY_ICON, UsersIcon } from './icons';
import { Money } from './Money';
import { PriceChart } from './PriceChart';
import { QueryComparison, SearchContext } from './SearchContext';
import { checkedTime, SourceNote } from './SourceNote';
import { VerdictBadge } from './VerdictBadge';

function ReasonItem({ r, sameNameMint }: { r: Reason; sameNameMint: string | null }) {
  const Icon = SEVERITY_ICON[r.severity];
  return (
    <li className="sl-reason" data-sev={r.severity}>
      <Icon />
      <div>
        {r.text}.
        {r.code === 'same_name' && sameNameMint && <> <Link href={`/t/${sameNameMint}`}>See the listed one</Link>.</>}
        <SourceNote sources={[r.source]} />
      </div>
    </li>
  );
}

const ANSWER: Record<Tri, string> = { yes: 'Yes', no: 'No', unknown: 'Unknown' };

function CapabilityRow({ label, value, flagged, calm }: { label: string; value: Tri; flagged: boolean; calm: boolean }) {
  // Colour only when the rules flagged it (risky) or it is clearly safe; listed-issuer powers stay neutral.
  // `calm`: on a Caution or Warning page, passed checks stay neutral so green never outweighs the verdict.
  const sev = value === 'yes' && flagged ? 'warning' : value === 'no' && !calm ? 'ok' : undefined;
  const Icon = sev === 'warning' ? SEVERITY_ICON.warning : sev === 'ok' ? SEVERITY_ICON.ok : null;
  return (
    <li className="sl-row" data-sev={sev}>
      <span>{label}</span>
      <b>{Icon && <Icon />}{ANSWER[value]}</b>
    </li>
  );
}

const tri = (b: boolean): Tri => (b ? 'yes' : 'no');
const poolDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
// Below this, a pool's size says little: almost nobody can be trading against it.
const QUIET_VOLUME_USD = 100;
const tradeTime = new Intl.DateTimeFormat('en', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC',
});

function Stat({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="sl-stat">
      <dt>{label}</dt>
      <dd>{children}</dd>
      {note && <small>{note}</small>}
    </div>
  );
}

/** What to do when the verdict is Warning: the moment a newcomer most needs a next step. */
function NextSteps() {
  return (
    <section className="sl-nextsteps" aria-labelledby="next-steps">
      <h2 id="next-steps">If someone sent you this</h2>
      <ul>
        <li>Don&apos;t connect your wallet to any site that promotes it.</li>
        <li>Don&apos;t send money or buy more to &ldquo;unlock&rdquo; or claim it.</li>
        <li>If it is already in your wallet, you can leave it there. Holding it does nothing on its own.</li>
      </ul>
    </section>
  );
}

export function TokenResult({ report }: { report: TokenReport }) {
  const { facts: f, verdict, pool, finding, coverageNote, fx, profile, series } = report;
  const listed = f.coinId !== null;
  const [first, ...otherReasons] = verdict?.reasons ?? [];
  const flagged = new Set(verdict?.reasons.map((r) => r.code));
  const t = f.token2022;
  const launchPhase = f.launchComplete === false;
  const symbol = f.symbol || short(f.address);
  const name = f.name || symbol;
  const heading = shortText(name, 48);
  const ticker = shortText(symbol, 24);
  const longIdentity = heading !== name || ticker !== symbol;
  const counterpart = f.sameNameAs;
  const listedMint = counterpart?.mint;
  const distribution = profile?.distribution ?? (f.top10Pct !== null ? { top10: f.top10Pct, next10: null, next20: null, rest: null } : null);
  const showHolders = !launchPhase && !!distribution;
  // The holder panel already explains concentration for listed tokens; don't repeat it below.
  const level = verdict?.level ?? 'incomplete';
  // The holder panel explains concentration, and a fallback finding already states issuer powers; don't repeat either.
  const summarized: readonly string[] = first ? [] : SUMMARIZED_NOTES;
  const notes = (verdict?.notes ?? []).filter((n) => !(showHolders && n.code === 'listed_concentrated') && !summarized.includes(n.code));
  const fetched = Object.values(f.sources).filter((x): x is SourceRef => !!x).map((x) => x.fetchedAt);
  const checkedAt = fetched.length ? Math.min(...fetched) : null;
  // The lock share updates daily, so a younger pool may still show its value from before a lock.
  const lockTooNew = f.poolCreatedAt !== null && (checkedAt ?? f.poolCreatedAt) - f.poolCreatedAt < LOCK_CHECK_MIN_POOL_DAYS * 86_400_000;
  const lockShown = report.poolLock === 'checked' && !lockTooNew && f.lockedLiquidityPct !== null;
  const lockNote = report.poolLock === 'unavailable' ? 'Lock status unavailable' : lockTooNew ? 'Checked daily, not yet for this pool' : report.poolLock === 'missing' ? 'Not reported for this pool type'
    : listed && lockShown && f.lockedLiquidityPct! < UNLOCKED_LIQUIDITY_PCT ? 'Usual for a listed token' : undefined;
  const quiet = pool?.volumeUsd24h != null && f.liquidityUsd !== null && pool.volumeUsd24h < QUIET_VOLUME_USD;
  const top10Note = launchPhase ? 'Hidden during launch' : f.top10Pct === null || f.top10Pct <= 50 ? undefined : listed ? 'Usual for a listed token' : 'A few wallets can move the price';
  const verifyHref = listed ? `https://www.coingecko.com/en/coins/${f.coinId}` : `https://www.geckoterminal.com/solana/tokens/${f.address}`;
  const solscan = `https://solscan.io/token/${f.address}`;
  const poolHref = pool ? `https://www.geckoterminal.com/solana/pools/${pool.address}` : null;
  const controlSource = f.sources.rpc ?? (f.mintAuthority !== 'unknown' || f.freezeAuthority !== 'unknown' ? f.sources.info : undefined);

  return (
    <main className="sl-main">
      <Suspense fallback={null}><SearchContext mint={f.address} /></Suspense>
      <div className="sl-result">
        <section className="sl-note" data-level={verdict?.level} aria-labelledby="finding">
          <div className="sl-note-id">
            {/* Unlisted tokens show their initial: a borrowed logo would make a copy look legitimate */}
            {profile?.imageUrl && listed ? (
              // eslint-disable-next-line @next/next/no-img-element -- token images come from CoinGecko's CDN as-is
              <img className="sl-logo" src={profile.imageUrl} alt="" width={40} height={40} />
            ) : (
              <div className="sl-logo" aria-hidden>{tokenInitial(symbol)}</div>
            )}
            <div className="sl-case-body">
              <p className="sl-title" data-long={longIdentity || undefined}>{heading}{name !== symbol && <span> {ticker}</span>}</p>
              {profile?.description && <p className="sl-desc">{profile.description}</p>}
            </div>
          </div>

          <div className="sl-note-finding">
            <div className="sl-note-verdict">
              <VerdictBadge level={level} size="lg" />
              {checkedAt !== null && <span className="sl-checked">Checked <time dateTime={new Date(checkedAt).toISOString()}>{checkedTime(checkedAt)}</time></span>}
            </div>
            <h1 id="finding" className="sl-finding">{finding}</h1>
            {listed && <p className="sl-caveat">{LISTED_CAVEAT}</p>}
            {coverageNote && <p className="sl-caveat">{coverageNote}</p>}
            <SourceNote sources={first ? [first.source, first.code === 'young_concentrated' ? f.sources.data : undefined] : [f.sources.listing, controlSource]} />
          </div>

          {level === 'warning' && <NextSteps />}

          {counterpart && listedMint ? (
            <AddressCheck address={f.address} listedMint={listedMint} listedName={counterpart.name} ticker={ticker} />
          ) : (
            <>
              <p className="sl-mint sl-mono">{f.address}</p>
              {!listed && <Suspense fallback={null}><QueryComparison mint={f.address} /></Suspense>}
            </>
          )}

          <div className="sl-note-actions">
            <nav className="sl-links" aria-label="Verify this token">
              <ExternalLink href={solscan}>Check the address on Solscan</ExternalLink>
              <a className="sl-narrow-only" href="#issuer-controls">What the issuer can do</a>
              <ExternalLink href={verifyHref}>{listed ? 'CoinGecko listing' : 'GeckoTerminal'}</ExternalLink>
            </nav>
            <CopyButton className="sl-btn sl-btn-quiet" text={f.address} label="Copy address" ariaLabel={`Copy address ${f.address}`} />
            <CopyButton className="sl-linkbtn" label="Copy report link" />
          </div>

          {longIdentity && <details className="sl-token-labels">
            <DisclosureSummary>Full token name and ticker</DisclosureSummary>
            <div>{name}</div>
            {name !== symbol && <div className="sl-mono">{symbol}</div>}
          </details>}

          <div>
            <dl className="sl-stats">
              <Stat label="Price" note={profile?.priceChange24h != null ? `${pct(profile.priceChange24h)} in 24h` : undefined}>
                {f.priceUsd !== null ? <Money usd={f.priceUsd} fx={fx} /> : '—'}
              </Stat>
              <Stat label="Pool size" note={quiet ? 'Almost no trading in 24h' : undefined}>{f.liquidityUsd !== null ? formatUsd(f.liquidityUsd) : '—'}</Stat>
              {report.poolLock !== null && <Stat label="Locked in pool" note={lockNote}>{lockShown ? `${Math.floor(f.lockedLiquidityPct!)}%` : '—'}</Stat>}
              <Stat label="Top 10 hold" note={top10Note}>{!launchPhase && f.top10Pct !== null ? `${Math.round(f.top10Pct)}%` : '—'}</Stat>
              <Stat label="Pool age" note={f.poolCreatedAt !== null ? `Opened ${poolDate.format(f.poolCreatedAt)}` : undefined}>{f.poolCreatedAt !== null ? ageText((checkedAt ?? f.poolCreatedAt) - f.poolCreatedAt) : '—'}</Stat>
            </dl>
            {lockShown && <p className="sl-caveat">Locked money can&apos;t be pulled from the pool. It doesn&apos;t stop holders from selling.</p>}
            {pool && poolHref && <p className="sl-source">Main trading pool · <ExternalLink href={poolHref}>{pool.name || 'View pool on GeckoTerminal'}</ExternalLink></p>}
            <SourceNote sources={[f.sources.data, f.sources.info, f.sources.pool]} />
          </div>

          {(profile?.website || profile?.twitter) && <nav className="sl-links" aria-label="Token profile links">
            {profile.website && <ExternalLink href={profile.website} rel="noreferrer nofollow">Token website</ExternalLink>}
            {profile.twitter && <ExternalLink href={`https://x.com/${profile.twitter}`} rel="noreferrer nofollow">X profile</ExternalLink>}
          </nav>}
        </section>

        <section className="sl-panel sl-result-more" id="issuer-controls">
          <div className="sl-panel-head"><h2>What the issuer can still do</h2>{t && <span className="sl-caveat">Uses Solana&apos;s newer token rules</span>}</div>
          <div className="sl-panel-body">
            <ul className="sl-rows">
              <CapabilityRow label="Print more tokens" value={f.mintAuthority} flagged={flagged.has('mint_authority')} calm={level !== 'ok'} />
              <CapabilityRow label="Freeze your tokens" value={f.freezeAuthority} flagged={flagged.has('freeze_authority')} calm={level !== 'ok'} />
              {t && <CapabilityRow label="Take tokens from your wallet" value={tri(t.permanentDelegate)} flagged={flagged.has('permanent_delegate')} calm={level !== 'ok'} />}
              {t && <CapabilityRow label="Charge a fee on every transfer" value={tri(!!t.transferFeeBps)} flagged={flagged.has('transfer_fee')} calm={level !== 'ok'} />}
              {t && <CapabilityRow label="Run custom code on transfers" value={tri(t.transferHook)} flagged={flagged.has('transfer_hook')} calm={level !== 'ok'} />}
              {t && <CapabilityRow label="Block selling or sending" value={tri(t.nonTransferable)} flagged={flagged.has('non_transferable')} calm={level !== 'ok'} />}
            </ul>
            <SourceNote sources={[controlSource]} extra={!f.sources.rpc ? 'Creator controls unavailable.' : undefined} />
          </div>
        </section>

        <aside className="sl-side" aria-label="Details">
          {otherReasons.length > 0 && (
            <section className="sl-panel">
              <div className="sl-panel-head"><h2>Why</h2></div>
              <div className="sl-panel-body">
                <ul className="sl-reasons">{otherReasons.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={listedMint ?? null} />)}</ul>
              </div>
            </section>
          )}

          {notes.length > 0 && (
            <section className="sl-panel">
              <div className="sl-panel-head"><h2>Good to know</h2></div>
              <div className="sl-panel-body">
                <ul className="sl-reasons">{notes.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
              </div>
            </section>
          )}

          <section className="sl-panel">
            <div className="sl-panel-head"><h2 className="sl-panel-title"><UsersIcon />Who holds it</h2></div>
            <div className="sl-panel-body">
              {showHolders && distribution ? (
                <HolderBar distribution={distribution} holdersCount={profile?.holdersCount ?? null} listed={listed} />
              ) : (
                <>
                  {!launchPhase && profile?.holdersCount != null && <p className="sl-caveat">{profile.holdersCount.toLocaleString('en-US')} holders</p>}
                  <p className="sl-caveat">{launchPhase ? 'Distribution is hidden during the launch phase, when the launchpad can hold most of the supply.' : report.holders === 'unavailable' ? 'Holder data unavailable.' : 'No holder distribution found on CoinGecko.'}</p>
                </>
              )}
              {!launchPhase && <SourceNote sources={[f.sources.info]} extra={showHolders ? 'Holder data may be incomplete.' : undefined} />}
            </div>
          </section>

          {series && (
            <section className="sl-panel">
              <div className="sl-panel-head"><h2>Next to Bitcoin</h2><span className="sl-caveat">{series.days} {series.days === 1 ? 'day' : 'days'}</span></div>
              <div className="sl-panel-body">
                {level === 'warning' ? (
                  // A flat price on a warned token usually means nobody trades it; don't let it read as "held its value".
                  <>
                    <p className="sl-caveat">A steady price on a token few people trade means there is no real market, not that it is stable.</p>
                    <details className="sl-inline-details">
                      <DisclosureSummary>Show the price next to Bitcoin</DisclosureSummary>
                      <PriceChart series={series} symbol={symbol} fx={fx} />
                    </details>
                  </>
                ) : <PriceChart series={series} symbol={symbol} fx={fx} />}
                <SourceNote sources={report.seriesSources} extra={pool?.name ? `Main trading pool ${pool.name}.` : undefined} />
              </div>
            </section>
          )}

          {pool && (
            <section className="sl-panel sl-activity" aria-labelledby="trading-activity">
              <div className="sl-panel-head">
                <h2 id="trading-activity" className="sl-panel-title"><ActivityIcon />Trading activity</h2>
                <span className="sl-caveat">{pool.name || 'Main trading pool'}</span>
              </div>
              <div className="sl-panel-body">
                <dl className="sl-rows">
                  <div className="sl-row">
                    <dt>Traded in 24h (USD)</dt>
                    <dd>{pool.volumeUsd24h !== null ? formatUsd(pool.volumeUsd24h) : 'Unavailable'}</dd>
                  </div>
                  {pool.sells24h !== null && <div className="sl-row">
                    <dt>Sales in 24h</dt>
                    <dd>{pool.sells24h.toLocaleString('en-US')}</dd>
                  </div>}
                  <div className="sl-row">
                    <dt>Last trade</dt>
                    <dd>{pool.lastTradeAt !== null ? <time dateTime={new Date(pool.lastTradeAt).toISOString()}>{tradeTime.format(pool.lastTradeAt)} UTC</time> : 'Unavailable'}</dd>
                  </div>
                </dl>
                <SourceNote sources={[f.sources.data]} />
              </div>
            </section>
          )}
        </aside>

      </div>

      <div className="sl-footer">
        <HelpfulVote mint={f.address} />
        <CurrencyPicker fx={fx} />
      </div>
    </main>
  );
}
