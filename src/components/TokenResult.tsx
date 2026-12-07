import Link from 'next/link';
import { formatUsd } from '@/lib/format';
import type { TokenReport } from '@/lib/report';
import { summarize } from '@/lib/summary';
import type { Reason, Tri } from '@/lib/types';
import { pct } from '@/lib/whatif';
import { AddressCheck } from './AddressCheck';
import { LISTED_CAVEAT, short } from './ChoiceList';
import { CopyButton } from './CopyButton';
import { CurrencyPicker } from './CurrencyPicker';
import { HelpfulVote } from './HelpfulVote';
import { HolderBar } from './HolderBar';
import { SEVERITY_ICON } from './icons';
import { Money } from './Money';
import { Notice } from './Notice';
import { PriceChart } from './PriceChart';
import { SourceNote } from './SourceNote';
import { VerdictBadge } from './VerdictBadge';

function ReasonItem({ r, sameNameMint }: { r: Reason; sameNameMint: string | null }) {
  const Icon = SEVERITY_ICON[r.severity];
  return (
    <li className="sl-reason" data-sev={r.severity}>
      <Icon />
      <span>
        {r.text}.
        {r.code === 'same_name' && sameNameMint && <> <Link href={`/t/${sameNameMint}`}>See the listed one</Link>.</>}
      </span>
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

function age(ms: number): string {
  const h = ms / 3_600_000;
  if (h < 1) return 'Under an hour';
  if (h < 48) return `${Math.floor(h)} ${Math.floor(h) === 1 ? 'hour' : 'hours'}`;
  const d = h / 24;
  if (d < 60) return `${Math.floor(d)} days`;
  if (d < 730) return `${Math.floor(d / 30)} months`;
  return `${Math.floor(d / 365)} years`;
}

const tri = (b: boolean): Tri => (b ? 'yes' : 'no');
const utc = (ms: number) => `${new Date(ms).toISOString().slice(11, 16)} UTC`;

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="sl-stat">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function TokenResult({ report }: { report: TokenReport }) {
  const { facts: f, verdict, fx, profile, series, generatedAt: now } = report;
  const listed = f.coinId !== null;
  const flagged = new Set([...(verdict?.reasons ?? []), ...(verdict?.notes ?? [])].filter((r) => r.severity !== 'info').map((r) => r.code));
  const t = f.token2022;
  const launchPhase = f.launchComplete === false;
  const symbol = f.symbol || short(f.address);
  const fetched = Object.values(f.sources).map((s) => s!.fetchedAt);
  const updated = fetched.length ? Math.min(...fetched) : now;
  const official = f.sameNameAs?.mint && f.sameNameAs.mint !== f.address ? f.sameNameAs : null;
  const distribution = profile?.distribution ?? (f.top10Pct !== null ? { top10: f.top10Pct, next10: null, next20: null, rest: null } : null);
  const showHolders = !launchPhase && !!distribution;
  // The holder panel already explains concentration for listed tokens; don't repeat it below.
  const notes = (verdict?.notes ?? []).filter((n) => !(showHolders && n.code === 'listed_concentrated'));
  const verifyHref = listed ? `https://www.coingecko.com/en/coins/${f.coinId}` : `https://www.geckoterminal.com/solana/tokens/${f.address}`;

  return (
    <main className="sl-main">
      <div className="sl-result">
        <section className="sl-note" data-level={verdict?.level} aria-label="Token">
          <div className="sl-note-id">
            {profile?.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- token images come from CoinGecko's CDN as-is
              <img className="sl-logo" src={profile.imageUrl} alt="" width={56} height={56} />
            ) : (
              <div className="sl-logo" aria-hidden>{symbol.charAt(0).toUpperCase()}</div>
            )}
            <div className="sl-case-body">
              <h1 className="sl-title">{f.name && f.name !== symbol ? f.name : symbol}{f.name && f.name !== symbol && <span>{symbol}</span>}</h1>
              {profile?.description && <p className="sl-desc">{profile.description}</p>}
            </div>
          </div>

          <div className="sl-note-verdict">
            {verdict ? <VerdictBadge level={verdict.level} /> : <Notice tone="caution" title="Market data loading, retry in 30 s">No verdict from incomplete data.</Notice>}
            <span className="sl-source">Solana token · checked {utc(updated)}{report.stale ? ', may be a few minutes old' : ''}</span>
          </div>
          <p className="sl-summary">{summarize(f, now, report.partial)}</p>

          {official && <AddressCheck address={f.address} officialMint={official.mint!} officialName={official.name} />}

          <div>
            <dl className="sl-stats">
              <Stat label="Price">
                {f.priceUsd !== null ? <Money usd={f.priceUsd} fx={fx} /> : '—'}
                {profile?.priceChange24h != null && <small> {pct(profile.priceChange24h)} 24h</small>}
              </Stat>
              <Stat label="Pool size">{f.liquidityUsd !== null ? formatUsd(f.liquidityUsd) : '—'}</Stat>
              <Stat label="Top 10 hold">{!launchPhase && f.top10Pct !== null ? `${Math.round(f.top10Pct)}%` : '—'}</Stat>
              <Stat label="Trading for">{f.poolCreatedAt !== null ? age(now - f.poolCreatedAt) : '—'}</Stat>
            </dl>
            <SourceNote
              sources={[f.sources.data, f.sources.info]}
              extra={[!listed && 'Pool size is self-reported for unlisted tokens.', launchPhase && 'Holders are hidden in the launch phase, when the launchpad holds most of the supply.', listed && f.poolCreatedAt !== null && 'Trading time is measured from its busiest pools.'].filter(Boolean).join(' ') || undefined}
            />
          </div>

          <p className="sl-caveat">{listed ? `Listed on CoinGecko. ${LISTED_CAVEAT}` : 'Not listed on CoinGecko.'}{t ? ' Uses the Token-2022 program.' : ''}</p>
          <div className="sl-note-actions">
            <CopyButton className="sl-btn sl-btn-quiet" label="Copy link to this result" />
            <CopyButton className="sl-linkbtn sl-mono" text={f.address} label={short(f.address)} ariaLabel={`Copy address ${f.address}`} icon />
            <nav className="sl-links" aria-label="Check it elsewhere">
              <a href={`https://solscan.io/token/${f.address}`} rel="noreferrer">Solscan</a>
              <a href={verifyHref} rel="noreferrer">{listed ? 'CoinGecko' : 'GeckoTerminal'}</a>
              {profile?.website && <a href={profile.website} rel="noreferrer nofollow">{profile.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>}
              {profile?.twitter && <a href={`https://x.com/${profile.twitter}`} rel="noreferrer nofollow">X profile</a>}
            </nav>
          </div>
        </section>

        <aside className="sl-side" aria-label="Details">
          {verdict && verdict.reasons.length > 0 && (
            <section className="sl-panel">
              <div className="sl-panel-head"><h2>Why</h2></div>
              <div className="sl-panel-body">
                <ul className="sl-reasons">{verdict.reasons.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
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

          {showHolders && distribution && (
            <section className="sl-panel">
              <div className="sl-panel-head"><h2>Who holds it</h2></div>
              <div className="sl-panel-body">
                <HolderBar distribution={distribution} holdersCount={profile?.holdersCount ?? null} listed={listed} />
                <SourceNote sources={[f.sources.info]} extra="Holder data may be incomplete." />
              </div>
            </section>
          )}

          {series && (
            <section className="sl-panel">
              <div className="sl-panel-head"><h2>Next to Bitcoin</h2><span className="sl-caveat">{series.days >= 28 ? 'Last 30 days' : `Last ${series.days === 1 ? 'day' : `${series.days} days`}`}</span></div>
              <div className="sl-panel-body"><PriceChart series={series} symbol={symbol} fx={fx} /></div>
            </section>
          )}
        </aside>

      <div className="sl-result-more">
        <section className="sl-panel">
          <div className="sl-panel-head"><h2>What the creator can still do</h2></div>
          <div className="sl-panel-body">
            <ul className="sl-rows">
              <CapabilityRow label="Print more tokens" value={f.mintAuthority} flagged={flagged.has('mint_authority')} />
              <CapabilityRow label="Freeze your tokens" value={f.freezeAuthority} flagged={flagged.has('freeze_authority')} />
              {t && <CapabilityRow label="Take tokens from your wallet" value={tri(t.permanentDelegate)} flagged={flagged.has('permanent_delegate')} />}
              {t && <CapabilityRow label="Charge a fee on every transfer" value={tri(!!t.transferFeeBps)} flagged={flagged.has('transfer_fee')} />}
              {t && <CapabilityRow label="Run custom code on transfers" value={tri(t.transferHook)} flagged={flagged.has('transfer_hook')} />}
              {t && <CapabilityRow label="Block selling or sending" value={tri(t.nonTransferable)} flagged={flagged.has('non_transferable')} />}
            </ul>
            <SourceNote sources={[f.sources.rpc, f.sources.info]} />
          </div>
        </section>

      </div>
      </div>

      <div className="sl-footer">
        <HelpfulVote mint={f.address} />
        <CurrencyPicker fx={fx} />
      </div>
    </main>
  );
}
