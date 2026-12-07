import Link from 'next/link';
import type { TokenReport } from '@/lib/report';
import { HARD_TO_SELL_USD } from '@/lib/rules';
import { summarize } from '@/lib/summary';
import type { Reason, Tri } from '@/lib/types';
import { pct, periodsToShow } from '@/lib/whatif';
import { Attribution } from './Attribution';
import { BtcCompare } from './BtcCompare';
import { LISTED_CAVEAT, short } from './ChoiceList';
import { CopyButton } from './CopyButton';
import { CurrencyPicker } from './CurrencyPicker';
import { HelpfulVote } from './HelpfulVote';
import { SEVERITY_ICON } from './icons';
import { Money } from './Money';
import { Notice } from './Notice';
import { SourceNote } from './SourceNote';
import { VerdictBadge } from './VerdictBadge';

function ReasonItem({ r, sameNameMint }: { r: Reason; sameNameMint: string | null }) {
  const Icon = SEVERITY_ICON[r.severity];
  return (
    <li className="sl-reason" data-sev={r.severity}>
      <Icon />
      <span>
        {r.text}
        {r.code === 'same_name' && sameNameMint && (
          <> — <Link href={`/t/${sameNameMint}`}>see the listed one</Link></>
        )}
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

function Stat({ label, children, note }: { label: string; children: React.ReactNode; note: string }) {
  return (
    <div className="sl-stat">
      <dt>{label}</dt>
      <dd>{children}</dd>
      <small>{note}</small>
    </div>
  );
}

export function TokenResult({ report }: { report: TokenReport }) {
  const { facts: f, verdict, fx, generatedAt: now } = report;
  const listed = f.coinId !== null;
  const flagged = new Set([...(verdict?.reasons ?? []), ...(verdict?.notes ?? [])].filter((r) => r.severity !== 'info').map((r) => r.code));
  const t = f.token2022;
  const launchPhase = f.launchComplete === false;
  const symbol = f.symbol || short(f.address);
  const vsBtc = report.vsBtc && periodsToShow(report.vsBtc).length ? report.vsBtc : null;
  const week = vsBtc ? vsBtc[periodsToShow(vsBtc).includes(7) ? 7 : periodsToShow(vsBtc).slice(-1)[0]] : null;
  const fetched = Object.values(f.sources).map((s) => s!.fetchedAt);
  const staleMin = report.stale && fetched.length ? Math.max(1, Math.round((now - Math.min(...fetched)) / 60_000)) : 0;
  const notes = verdict?.notes ?? [];

  return (
    <main className="sl-main">
      <section className="sl-case" data-level={verdict?.level} aria-label="Token">
        <div className="sl-logo" aria-hidden>{symbol.charAt(0).toUpperCase()}</div>
        <div className="sl-case-body">
          <h1 className="sl-title">{symbol}{f.name && f.name !== symbol && <span>{f.name}</span>}</h1>
          <div className="sl-chips">
            <CopyButton className="sl-chip sl-chip-address" text={f.address} label={short(f.address)} ariaLabel={`Copy address ${f.address}`} icon />
            <span className="sl-chip">{listed ? 'Listed on CoinGecko' : 'Not listed on CoinGecko'}</span>
            {t && <span className="sl-chip">Token-2022</span>}
          </div>
          {listed && <p className="sl-caveat">{LISTED_CAVEAT}</p>}
          {verdict ? (
            <div className="sl-case-actions"><VerdictBadge level={verdict.level} /></div>
          ) : (
            <Notice tone="caution" title="Market data loading — retry in 30 s">No verdict from incomplete data.</Notice>
          )}
          <p className="sl-summary">{summarize(f, now, report.partial)}</p>
          {verdict && verdict.reasons.length > 0 && (
            <ul className="sl-reasons">{verdict.reasons.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
          )}
          <div className="sl-case-actions">
            <CopyButton className="sl-btn sl-btn-quiet" label="Copy link to this result" />
            {report.stale && <span className="sl-source">Data as of {staleMin} min ago.</span>}
          </div>
        </div>
      </section>

      <dl className="sl-stats">
        <Stat label="Price" note="From CoinGecko">{f.priceUsd !== null ? <Money usd={f.priceUsd} fx={fx} /> : '—'}</Stat>
        <Stat label="Pool size" note={listed ? 'Top pools' : 'Self-reported'}>{f.liquidityUsd !== null ? <Money usd={f.liquidityUsd} fx={fx} /> : '—'}</Stat>
        <Stat label="Top 10 hold" note={launchPhase ? 'Hidden in launch phase' : f.top10Pct !== null ? 'May be incomplete' : 'Not available yet'}>
          {!launchPhase && f.top10Pct !== null ? `${f.top10Pct.toFixed(0)}%` : '—'}
        </Stat>
        <Stat label="Trading for" note={listed ? 'Busiest pools' : 'Oldest busy pool'}>{f.poolCreatedAt !== null ? age(now - f.poolCreatedAt) : '—'}</Stat>
        {week && (
          <Stat label={`${week.actualDays === 1 ? '1 day' : `${week.actualDays} days`} vs Bitcoin`} note="Token / Bitcoin">
            {pct(week.tokenPct)} / {pct(week.btcPct)}
          </Stat>
        )}
      </dl>

      <div className="sl-grid">
        <section className={`sl-panel ${vsBtc ? 'sl-span-7' : 'sl-span-12'}`}>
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

        {vsBtc && (
          <div className="sl-span-5">
            <BtcCompare data={vsBtc} fx={fx} />
          </div>
        )}

        <section className="sl-panel sl-span-4">
          <div className="sl-panel-head"><h2>Can you sell it easily</h2></div>
          <div className="sl-panel-body">
            {f.liquidityUsd !== null ? (
              <>
                <div className="sl-figure"><Money usd={f.liquidityUsd} fx={fx} /></div>
                <p>
                  {f.liquidityUsd < HARD_TO_SELL_USD
                    ? 'Little money in its pools — selling even a few hundred dollars could move the price a lot.'
                    : 'This much money sits in its trading pools, so small sales should go through.'}
                </p>
              </>
            ) : (
              <p>{f.hasMarketData ? 'Its pools report no size yet.' : 'Nothing trades this yet — you may not be able to sell it.'}</p>
            )}
            <SourceNote sources={[f.sources.data]} extra={listed ? undefined : 'Pool size is self-reported for unlisted tokens.'} />
          </div>
        </section>

        <section className="sl-panel sl-span-4">
          <div className="sl-panel-head"><h2>Who holds most of it</h2></div>
          <div className="sl-panel-body">
            {launchPhase ? (
              <p className="sl-muted">Not shown while the token is in its launch phase: the launchpad holds most of the supply until then.</p>
            ) : f.top10Pct !== null ? (
              <>
                <div className="sl-figure">{f.top10Pct.toFixed(0)}%</div>
                <div className="sl-bar" aria-hidden><i style={{ width: `${Math.min(f.top10Pct, 100)}%` }} /></div>
                <p>The 10 largest wallets hold {f.top10Pct.toFixed(0)}% of it.{listed && f.top10Pct > 50 ? ' For listed tokens these are often team or treasury wallets.' : ''}</p>
                <SourceNote sources={[f.sources.info]} extra="Holder data may be incomplete." />
              </>
            ) : (
              <p className="sl-muted">Holder data isn&apos;t available for this token yet.</p>
            )}
          </div>
        </section>

        <section className="sl-panel sl-span-4">
          <div className="sl-panel-head"><h2>Good to know</h2></div>
          <div className="sl-panel-body">
            {notes.length > 0 ? (
              <ul className="sl-reasons">{notes.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
            ) : (
              <p className="sl-muted">Nothing more to add about this token.</p>
            )}
            {f.poolCreatedAt !== null && (
              <p className="sl-source">
                Trading for {age(now - f.poolCreatedAt).toLowerCase()}{listed ? ', measured from its busiest pools; the token itself may be older' : ''}.
              </p>
            )}
          </div>
        </section>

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
