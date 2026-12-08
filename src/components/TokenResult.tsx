import Link from 'next/link';
import { formatUsd, shortText, tokenInitial } from '@/lib/format';
import type { TokenReport } from '@/lib/report';
import type { Reason, Tri } from '@/lib/types';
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
import { SourceNote } from './SourceNote';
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

function CapabilityRow({ label, value, flagged }: { label: string; value: Tri; flagged: boolean }) {
  // Colour only when the rules flagged it (risky) or it is clearly safe; listed-issuer powers stay neutral.
  const sev = value === 'yes' && flagged ? 'warning' : value === 'no' ? 'ok' : undefined;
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
const tradeTime = new Intl.DateTimeFormat('en', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC',
});

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="sl-stat">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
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
  const notes = (verdict?.notes ?? []).filter((n) => !(showHolders && n.code === 'listed_concentrated'));
  const verifyHref = listed ? `https://www.coingecko.com/en/coins/${f.coinId}` : `https://www.geckoterminal.com/solana/tokens/${f.address}`;
  const solscan = `https://solscan.io/token/${f.address}`;
  const poolHref = pool ? `https://www.geckoterminal.com/solana/pools/${pool.address}` : null;
  const controlSource = f.sources.rpc ?? (f.mintAuthority !== 'unknown' || f.freezeAuthority !== 'unknown' ? f.sources.info : undefined);

  return (
    <main className="sl-main">
      <div className="sl-result">
        <section className="sl-note" data-level={verdict?.level} aria-label="Token">
          <div className="sl-note-id">
            {profile?.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- token images come from CoinGecko's CDN as-is
              <img className="sl-logo" src={profile.imageUrl} alt="" width={56} height={56} />
            ) : (
              <div className="sl-logo" aria-hidden>{tokenInitial(symbol)}</div>
            )}
            <div className="sl-case-body">
              <h1 className="sl-title" data-long={longIdentity || undefined}>{heading}{name !== symbol && <span> {ticker}</span>}</h1>
              {profile?.description && <p className="sl-desc">{profile.description}</p>}
            </div>
          </div>

          <div className="sl-note-finding">
            <div className="sl-note-verdict"><VerdictBadge level={verdict?.level ?? 'incomplete'} /></div>
            <p className="sl-summary">{finding}</p>
            <SourceNote sources={first ? [first.source, first.code === 'young_concentrated' ? f.sources.data : undefined] : [f.sources.listing, controlSource]} />
            {verdict?.level === 'ok' && <p className="sl-caveat">No warnings in the completed checks.</p>}
            {coverageNote && <p className="sl-caveat">{coverageNote}</p>}
          </div>

          {counterpart && listedMint ? (
            <AddressCheck address={f.address} listedMint={listedMint} listedName={counterpart.name} ticker={ticker} />
          ) : <p className="sl-mint sl-mono">{f.address}</p>}

          <div className="sl-note-actions">
            <nav className="sl-links" aria-label="Verify this token">
              <ExternalLink href={solscan}>Verify mint on Solscan</ExternalLink>
              <a href="#issuer-controls">See issuer controls</a>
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
              <Stat label="Price">
                {f.priceUsd !== null ? <Money usd={f.priceUsd} fx={fx} /> : '—'}
                {profile?.priceChange24h != null && <small>{pct(profile.priceChange24h)} 24h in pool</small>}
              </Stat>
              <Stat label="Pool size">{f.liquidityUsd !== null ? formatUsd(f.liquidityUsd) : <small>Unavailable</small>}</Stat>
              <Stat label="Top 10 hold">{!launchPhase && f.top10Pct !== null ? `${Math.round(f.top10Pct)}%` : '—'}</Stat>
              <Stat label="Pool created">{f.poolCreatedAt !== null ? <small>{poolDate.format(f.poolCreatedAt)} UTC</small> : '—'}</Stat>
            </dl>
            {pool && poolHref && <p className="sl-source">Reference pool · <ExternalLink href={poolHref}>{pool.name || 'View pool on GeckoTerminal'}</ExternalLink></p>}
            <SourceNote sources={[f.sources.data, f.sources.info]} />
          </div>

          {listed && <p className="sl-caveat">{LISTED_CAVEAT}</p>}
          {(profile?.website || profile?.twitter) && <nav className="sl-links" aria-label="Token profile links">
            {profile.website && <ExternalLink href={profile.website} rel="noreferrer nofollow">Token website</ExternalLink>}
            {profile.twitter && <ExternalLink href={`https://x.com/${profile.twitter}`} rel="noreferrer nofollow">X profile</ExternalLink>}
          </nav>}
        </section>

        <section className="sl-panel sl-result-more" id="issuer-controls">
          <div className="sl-panel-head"><h2>What the issuer can still do</h2>{t && <span className="sl-caveat">Token-2022</span>}</div>
          <div className="sl-panel-body">
            <ul className="sl-rows">
              <CapabilityRow label="Print more tokens" value={f.mintAuthority} flagged={flagged.has('mint_authority')} />
              <CapabilityRow label="Freeze your tokens" value={f.freezeAuthority} flagged={flagged.has('freeze_authority')} />
              {t && <CapabilityRow label="Take tokens from your wallet" value={tri(t.permanentDelegate)} flagged={flagged.has('permanent_delegate')} />}
              {t && <CapabilityRow label="Charge a fee on every transfer" value={tri(!!t.transferFeeBps)} flagged={flagged.has('transfer_fee')} />}
              {t && <CapabilityRow label="Run custom code on transfers" value={tri(t.transferHook)} flagged={flagged.has('transfer_hook')} />}
              {t && <CapabilityRow label="Block selling or sending" value={tri(t.nonTransferable)} flagged={flagged.has('non_transferable')} />}
            </ul>
            <SourceNote sources={[controlSource]} extra={!f.sources.rpc ? 'Solana controls unavailable.' : undefined} />
            <ExternalLink className="sl-linkbtn" href={solscan}>Open mint on Solscan</ExternalLink>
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

          {pool && (
            <section className="sl-panel sl-activity" aria-labelledby="trading-activity">
              <div className="sl-panel-head">
                <h2 id="trading-activity" className="sl-panel-title"><ActivityIcon />Trading activity</h2>
                <span className="sl-caveat">{pool.name || 'Reference pool'}</span>
              </div>
              <div className="sl-panel-body">
                <dl className="sl-rows">
                  <div className="sl-row">
                    <dt>24h pool volume (USD)</dt>
                    <dd>{pool.volumeUsd24h !== null ? formatUsd(pool.volumeUsd24h) : 'Unavailable'}</dd>
                  </div>
                  {pool.sells24h !== null && <div className="sl-row">
                    <dt>Token sells in 24h</dt>
                    <dd>{pool.sells24h.toLocaleString('en-US')}</dd>
                  </div>}
                  <div className="sl-row">
                    <dt>Last pool trade</dt>
                    <dd>{pool.lastTradeAt !== null ? <time dateTime={new Date(pool.lastTradeAt).toISOString()}>{tradeTime.format(pool.lastTradeAt)} UTC</time> : 'Unavailable'}</dd>
                  </div>
                </dl>
                <SourceNote sources={[f.sources.data]} />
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
                <PriceChart series={series} symbol={symbol} fx={fx} />
                <SourceNote sources={report.seriesSources} extra={pool?.name ? `Reference pool ${pool.name}.` : undefined} />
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
