import Link from 'next/link';
import type { TokenReport } from '@/lib/report';
import type { Reason, Tri } from '@/lib/types';
import { HARD_TO_SELL_USD, YOUNG_POOL_DAYS } from '@/lib/rules';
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
    <li className="tc-reason" data-sev={r.severity}>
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
    <li className="tc-row" data-sev={sev}>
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

export function TokenResult({ report }: { report: TokenReport }) {
  const { facts: f, verdict, fx, generatedAt: now } = report;
  const listed = f.coinId !== null;
  const flagged = new Set([...(verdict?.reasons ?? []), ...(verdict?.notes ?? [])].filter((r) => r.severity !== 'info').map((r) => r.code));
  const t = f.token2022;
  const launchPhase = f.launchComplete === false;
  const symbol = f.symbol || short(f.address);
  const vsBtc = report.vsBtc && Object.values(report.vsBtc).some(Boolean) ? report.vsBtc : null;
  const staleMin = report.stale ? Math.max(1, Math.round((now - Math.min(...Object.values(f.sources).map((s) => s!.fetchedAt))) / 60_000)) : 0;

  return (
    <main className="tc-result">
      <section className="tc-identity" aria-label="Token">
        <div className="tc-logo" aria-hidden>{symbol.charAt(0).toUpperCase()}</div>
        <h1 className="tc-name">{symbol}{f.name && <span>{f.name}</span>}</h1>
        <div className="tc-chips">
          <CopyButton className="tc-chip tc-chip-address" text={f.address} label={short(f.address)} ariaLabel={`Copy address ${f.address}`} icon />
          <span className="tc-chip">{listed ? 'Listed on CoinGecko' : 'Not listed on CoinGecko'}</span>
          {t && <span className="tc-chip">Token-2022</span>}
        </div>
        {listed && <p className="tc-caveat">{LISTED_CAVEAT}</p>}
        {verdict ? (
          <>
            <div><VerdictBadge level={verdict.level} /></div>
            {verdict.reasons.length > 0 ? (
              <ul className="tc-reasons">{verdict.reasons.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
            ) : (
              <p style={{ margin: 0 }}>None of our checks found a problem.</p>
            )}
          </>
        ) : (
          <Notice tone="caution" title="Market data loading — retry in 30 s">Below is what Solana itself says about this token. We don&apos;t give a verdict from incomplete data.</Notice>
        )}
        {report.stale && <p className="tc-source">Data as of {staleMin} min ago.</p>}
        <CopyButton className="tc-btn tc-btn-quiet" label="Copy link to this result" />
      </section>

      <div className="tc-grid">
        <article className="tc-fact">
          <h3>What the creator can still do</h3>
          <ul className="tc-rows">
            <CapabilityRow label="Print more tokens" value={f.mintAuthority} flagged={flagged.has('mint_authority')} />
            <CapabilityRow label="Freeze your tokens" value={f.freezeAuthority} flagged={flagged.has('freeze_authority')} />
            {t && <CapabilityRow label="Take tokens from your wallet" value={tri(t.permanentDelegate)} flagged={flagged.has('permanent_delegate')} />}
            {t && <CapabilityRow label="Charge a fee on every transfer" value={tri(!!t.transferFeeBps)} flagged={flagged.has('transfer_fee')} />}
            {t && <CapabilityRow label="Run custom code on transfers" value={tri(t.transferHook)} flagged={flagged.has('transfer_hook')} />}
            {t && <CapabilityRow label="Block selling or sending" value={tri(t.nonTransferable)} flagged={flagged.has('non_transferable')} />}
          </ul>
          <SourceNote sources={[f.sources.rpc, f.sources.info]} />
        </article>

        <article className="tc-fact">
          <h3>Can you sell it easily</h3>
          {f.liquidityUsd !== null ? (
            <>
              <div className="tc-fact-figure"><Money usd={f.liquidityUsd} fx={fx} /></div>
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
        </article>

        <article className="tc-fact">
          <h3>Who holds most of it</h3>
          {launchPhase ? (
            <p className="tc-muted">Not shown while the token is in its launch phase: the launchpad holds most of the supply until then.</p>
          ) : f.top10Pct !== null ? (
            <>
              <div className="tc-fact-figure">{f.top10Pct.toFixed(0)}%</div>
              <p>The 10 largest wallets hold {f.top10Pct.toFixed(0)}% of it.{listed && f.top10Pct > 50 ? ' For listed tokens these are often team or treasury wallets.' : ''}</p>
              <div className="tc-bar" aria-hidden><i style={{ width: `${Math.min(f.top10Pct, 100)}%` }} /></div>
              <SourceNote sources={[f.sources.info]} extra="Holder data may be incomplete." />
            </>
          ) : (
            <p className="tc-muted">Holder data isn&apos;t available for this token yet.</p>
          )}
        </article>

        <article className="tc-fact">
          <h3>How long it has traded</h3>
          {f.poolCreatedAt !== null ? (
            <>
              <div className="tc-fact-figure">{age(now - f.poolCreatedAt)}</div>
              <p>
                {launchPhase
                  ? 'Still in its launch phase — it trades differently until it graduates.'
                  : listed
                    ? 'Measured from its busiest pools; the token itself may be older.'
                    : now - f.poolCreatedAt < YOUNG_POOL_DAYS * 86_400_000
                      ? 'Its first pool opened recently. New tokens are the riskiest to hold.'
                      : 'Since its first trading pool opened.'}
              </p>
              <SourceNote sources={[f.sources.data]} />
            </>
          ) : (
            <p className="tc-muted">We found no trading pool for it.</p>
          )}
        </article>

        {verdict && verdict.notes.length > 0 && (
          <article className="tc-fact tc-span-2">
            <h3>Good to know</h3>
            <ul className="tc-reasons">{verdict.notes.map((r) => <ReasonItem key={r.code} r={r} sameNameMint={f.sameNameAs?.mint ?? null} />)}</ul>
          </article>
        )}

        {vsBtc && (
          <div className="tc-span-2">
            <BtcCompare data={vsBtc} fx={fx} />
          </div>
        )}

        <div className="tc-span-2 tc-fact">
          <HelpfulVote mint={f.address} />
          <div className="tc-footer">
            <Attribution />
            <CurrencyPicker fx={fx} />
          </div>
        </div>
      </div>
    </main>
  );
}
