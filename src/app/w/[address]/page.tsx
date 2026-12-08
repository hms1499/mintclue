import type { Metadata } from 'next';
import Link from 'next/link';
import { isAddress } from '@solana/kit';
import { notFound, redirect } from 'next/navigation';
import { LISTED_CAVEAT, short } from '@/components/ChoiceList';
import { CopyButton } from '@/components/CopyButton';
import { DisclosureSummary } from '@/components/DisclosureSummary';
import { WalletIcon } from '@/components/icons';
import { Money } from '@/components/Money';
import { Notice } from '@/components/Notice';
import { Shell } from '@/components/Shell';
import { VerdictBadge } from '@/components/VerdictBadge';
import { BusyError } from '@/lib/cache';
import { tokenInitial } from '@/lib/format';
import { classifyAccount } from '@/lib/solana';
import { buildWalletReport, type Holding } from '@/lib/wallet';

// A wallet address is sensitive: never indexed, no share image.
export const metadata: Metadata = { title: 'Wallet — MintClue', robots: { index: false, follow: false } };

function Row({ h, pnl }: { h: Holding; pnl: boolean }) {
  return (
    <li>
      <Link className="sl-item" href={`/t/${h.mint}`}>
        <span className="sl-logo" aria-hidden>{tokenInitial(h.symbol || h.name)}</span>
        <span>
          <strong>{h.name || short(h.mint)}</strong>
          <small>
            {h.symbol}, {h.listed ? 'listed on CoinGecko' : 'not listed'}
            {pnl && h.unrealizedPnlUsd !== null && <>, unrealized <Money usd={h.unrealizedPnlUsd} fx={null} /></>}
          </small>
        </span>
        <span className="sl-item-end">
          <span className="sl-num" style={{ fontWeight: 500 }}>{h.valueUsd !== null ? <Money usd={h.valueUsd} fx={null} /> : '—'}</span>
          {!h.spam && <VerdictBadge level={h.verdict.level} />}
        </span>
      </Link>
    </li>
  );
}

export default async function WalletPage({ params }: PageProps<'/w/[address]'>) {
  const { address } = await params;
  if (!isAddress(address)) notFound();
  const acc = await classifyAccount(address);
  if (acc.kind === 'mint') redirect(`/t/${address}`);
  if (acc.kind === 'token_account') redirect(`/t/${acc.mint}`);

  let report: Awaited<ReturnType<typeof buildWalletReport>> | null = null;
  let busy = 0;
  try {
    report = await buildWalletReport(address);
  } catch (e) {
    if (!(e instanceof BusyError)) throw e;
    busy = e.retryAfterSec;
  }

  const holdings = report && !('unavailable' in report) ? report.holdings : [];
  const real = holdings.filter((h) => !h.spam);
  const spam = holdings.filter((h) => h.spam);
  const pnl = !!report && !('unavailable' in report) && report.pnlSupported;

  return (
    <Shell>
      <main className="sl-main" data-width="narrow">
        <h1 className="sl-h1">What&apos;s in this wallet <span>Read-only. Nothing to connect.</span></h1>
        <div className="sl-chips">
          <CopyButton className="sl-chip sl-chip-address" text={address} label={short(address)} ariaLabel={`Copy address ${address}`} />
          <CopyButton className="sl-chip" label="Copy link" />
        </div>
        {busy > 0 && <Notice tone="busy" title={`Busy. Try again in ${busy} seconds`}>Many people are checking right now.</Notice>}
        {report && 'unavailable' in report && <Notice title="Wallet scan is temporarily unavailable.">You can still check any token by pasting its address above.</Notice>}
        {report && !('unavailable' in report) && (
          holdings.length === 0 ? (
            <Notice title="No tokens found in this wallet." />
          ) : (
            <>
              <dl className="sl-stats">
                <div className="sl-stat"><dt>Total value</dt><dd><Money usd={report.totalValueUsd} fx={null} /></dd><small>From CoinGecko{report.stale ? ', a few minutes old' : ''}</small></div>
                <div className="sl-stat"><dt>Tokens shown</dt><dd>{holdings.length}</dd><small>Largest first, up to 200</small></div>
                <div className="sl-stat"><dt>Unsolicited</dt><dd>{spam.length}</dd><small>{spam.length ? 'Folded below' : 'None found'}</small></div>
              </dl>
              <section className="sl-panel">
                <div className="sl-panel-head"><h2 className="sl-panel-title"><WalletIcon />Holdings</h2><span className="sl-caveat">{LISTED_CAVEAT}</span></div>
                <ul className="sl-list">{real.map((h) => <Row key={h.mint} h={h} pnl={pnl} />)}</ul>
                {spam.length > 0 && (
                  <details className="sl-details">
                    <DisclosureSummary>Unsolicited tokens ({spam.length})</DisclosureSummary>
                    <div style={{ padding: '0 16px 12px' }}>
                      <Notice tone="warning" title="Looks like unsolicited spam">Don&apos;t visit links in its name and don&apos;t try to sell it.</Notice>
                    </div>
                    <ul className="sl-list">{spam.map((h) => <Row key={h.mint} h={h} pnl={false} />)}</ul>
                  </details>
                )}
              </section>
              <p className="sl-caveat">Values of unlisted tokens are self-reported. Tap a token for its full check.</p>
            </>
          )
        )}
      </main>
    </Shell>
  );
}
