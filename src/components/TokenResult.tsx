import Link from 'next/link';
import { formatUsd } from '@/lib/format';
import type { TokenReport } from '@/lib/report';
import { summarize } from '@/lib/summary';
import type { Reason, Tri } from '@/lib/types';
import { pct } from '@/lib/whatif';
import { AddressCheck } from './AddressCheck';
import { Attribution } from './Attribution';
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
      <section className="sl-case sl-case-split" data-level={verdict?.level} aria-label="Token">
        <div className="sl-case-id">
          {profile?.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- token images come from CoinGecko's CDN as-is
            <img className="sl-logo" src={profile.imageUrl} alt="" width={56} height={56} loading="lazy" />
          ) : (
            <div className="sl-logo" aria-hidden>{symbol.charAt(0).toUpperCase()}</div>
          )}
          <div className="sl-case-body">
            <h1 className="sl-title">{symbol}{f.name && f.name !== symbol && <span>{f.name}</span>}</h1>
            {profile?.description && <p className="sl-muted" style={{ margin: 0 }}>{profile.description}</p>}
            <div className="sl-chips">
              <CopyButton className="sl-chip sl-chip-address" text={f.address} label={short(f.address)} ariaLabel={`Copy address ${f.address}`} icon />
              <span className="sl-chip">{listed ? 'Listed on CoinGecko' : 'Not listed on CoinGecko'}</span>
              {t && <span className="sl-chip">Token-2022</span>}
              {profile?.website && <a className="sl-chip" href={profile.website} rel="noreferrer nofollow">{profile.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>}
              {profile?.twitter && <a className="sl-chip" href={`https://x.com/${profile.twitter}`} rel="noreferrer nofollow">X</a>}
              <a className="sl-chip" href={`https://solscan.io/token/${f.address}`} rel="noreferrer">View on Solscan</a>
              <a className="sl-chip" href={verifyHref} rel="noreferrer">{listed ? 'View on CoinGecko' : 'View on GeckoTerminal'}</a>
            </div>
            {listed && <p className="sl-caveat">{LISTED_CAVEAT}</p>}
            {verdict ? (
              <div className="sl-case-actions"><VerdictBadge level={verdict.level} /></div>
            ) : (
              <Notice tone="caution" title="Market data loading, retry in 30 s">No verdict from incomplete data.</Notice>
            )}
            <p className="sl-summary">{summarize(f, now, report.partial)}</p>
            {verdict && verdict.reasons.length > 0 && (
              <ul className="sl-reasons">{verdict.reasons.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
            )}
          </div>
        </div>
        <div className="sl-case-price">
          <span className="sl-muted">Price</span>
          <strong>{f.priceUsd !== null ? <Money usd={f.priceUsd} fx={fx} /> : '—'}</strong>
          {profile?.priceChange24h != null && <span className="sl-muted">{pct(profile.priceChange24h)} in 24h</span>}
          <span className="sl-source">Updated {utc(updated)}{report.stale ? ', may be a few minutes old' : ''}</span>
          <CopyButton className="sl-btn sl-btn-quiet" label="Copy link to this result" />
        </div>
      </section>

      {official && <AddressCheck address={f.address} officialMint={official.mint!} officialName={official.name} />}

      <div>
        <dl className="sl-stats">
          <Stat label="Pool size">{f.liquidityUsd !== null ? formatUsd(f.liquidityUsd) : '—'}</Stat>
          <Stat label="Holders">{profile?.holdersCount != null ? profile.holdersCount.toLocaleString('en-US') : '—'}</Stat>
          <Stat label="Top 10 hold">{!launchPhase && f.top10Pct !== null ? `${Math.round(f.top10Pct)}%` : '—'}</Stat>
          <Stat label="Trading for">{f.poolCreatedAt !== null ? age(now - f.poolCreatedAt) : '—'}</Stat>
        </dl>
        <SourceNote
          sources={[f.sources.data, f.sources.info]}
          extra={[!listed && 'Pool size is self-reported for unlisted tokens.', launchPhase && 'Holders are hidden in the launch phase, when the launchpad holds most of the supply.', listed && f.poolCreatedAt !== null && 'Trading time is measured from its busiest pools.'].filter(Boolean).join(' ') || undefined}
        />
      </div>

      <div className="sl-grid">
        <section className={`sl-panel ${series ? 'sl-span-7' : 'sl-span-12'}`}>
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

        {series && (
          <section className="sl-panel sl-span-5">
            <div className="sl-panel-head"><h2>{series.days >= 28 ? 'Last 30 days' : `Last ${series.days === 1 ? 'day' : `${series.days} days`}`}, next to Bitcoin</h2></div>
            <div className="sl-panel-body"><PriceChart series={series} symbol={symbol} fx={fx} /></div>
          </section>
        )}

        {showHolders && distribution && (
          <section className={`sl-panel ${notes.length ? 'sl-span-7' : 'sl-span-12'}`}>
            <div className="sl-panel-head"><h2>Who holds it</h2></div>
            <div className="sl-panel-body">
              <HolderBar distribution={distribution} holdersCount={profile?.holdersCount ?? null} listed={listed} />
              <SourceNote sources={[f.sources.info]} extra="Holder data may be incomplete." />
            </div>
          </section>
        )}

        {notes.length > 0 && (
          <section className={`sl-panel ${showHolders ? 'sl-span-5' : 'sl-span-12'}`}>
            <div className="sl-panel-head"><h2>Good to know</h2></div>
            <div className="sl-panel-body">
              <ul className="sl-reasons">{notes.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
            </div>
          </section>
        )}

        <div className="sl-panel sl-span-12">
          <div className="sl-footer">
            <HelpfulVote mint={f.address} />
            <div className="sl-chips">
              <CurrencyPicker fx={fx} />
              <Attribution />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
