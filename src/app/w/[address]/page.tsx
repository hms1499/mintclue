import type { Metadata } from 'next';
import Link from 'next/link';
import { isAddress } from '@solana/kit';
import { notFound, redirect } from 'next/navigation';
import { Attribution } from '@/components/Attribution';
import { LISTED_CAVEAT, short } from '@/components/ChoiceList';
import { CopyButton } from '@/components/CopyButton';
import { Money } from '@/components/Money';
import { Notice } from '@/components/Notice';
import { Shell } from '@/components/Shell';
import { VerdictBadge } from '@/components/VerdictBadge';
import { BusyError } from '@/lib/cache';
import { classifyAccount } from '@/lib/solana';
import { buildWalletReport, type Holding } from '@/lib/wallet';

// A wallet address is sensitive: never indexed, no share image.
export const metadata: Metadata = { title: 'Wallet — Second Look', robots: { index: false, follow: false } };

function Row({ h, pnl }: { h: Holding; pnl: boolean }) {
  return (
    <li>
      <Link className="tc-choice" href={`/t/${h.mint}`} style={{ gridTemplateColumns: '40px 1fr auto' }}>
        <span className="tc-logo" aria-hidden>{(h.symbol || h.name || '?').charAt(0).toUpperCase()}</span>
        <span>
          <strong>{h.name || short(h.mint)}</strong>
          <small>
            {h.symbol} · {h.listed ? 'Listed on CoinGecko' : 'Not listed'}
            {pnl && h.unrealizedPnlUsd !== null && <> · unrealized <Money usd={h.unrealizedPnlUsd} fx={null} /></>}
          </small>
        </span>
        <span style={{ display: 'grid', justifyItems: 'end', gap: 4 }}>
          <span className="tc-num" style={{ fontWeight: 600 }}>{h.valueUsd !== null ? <Money usd={h.valueUsd} fx={null} /> : '—'}</span>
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
      <main className="tc-narrow">
        <h1>What&apos;s in this wallet</h1>
        <div className="tc-chips">
          <CopyButton className="tc-chip tc-chip-address" text={address} label={short(address)} ariaLabel={`Copy address ${address}`} icon />
          <CopyButton className="tc-chip" label="Copy link" />
        </div>
        {busy > 0 && <Notice tone="busy" title={`Busy — try again in ${busy} seconds`}>Many people are checking right now.</Notice>}
        {report && 'unavailable' in report && <Notice title="Wallet scan is temporarily unavailable.">You can still check any token by pasting its address above.</Notice>}
        {report && !('unavailable' in report) && (
          <>
            {holdings.length === 0 ? (
              <Notice title="No tokens found in this wallet." />
            ) : (
              <>
                <div className="tc-fact">
                  <h3>Total value</h3>
                  <div className="tc-fact-figure"><Money usd={report.totalValueUsd} fx={null} /></div>
                  <p className="tc-source">From CoinGecko{report.stale ? ', may be a few minutes old' : ''}. Values of unlisted tokens are self-reported.</p>
                </div>
                <p className="tc-muted" style={{ margin: 0 }}>Tap a token for its full check. Showing up to 200 holdings, largest first. {LISTED_CAVEAT}</p>
                <ul className="tc-choices">{real.map((h) => <Row key={h.mint} h={h} pnl={pnl} />)}</ul>
                {spam.length > 0 && (
                  <details className="tc-details">
                    <summary>Unsolicited tokens ({spam.length})</summary>
                    <Notice tone="warning" title="Looks like unsolicited spam">Don&apos;t visit links in its name and don&apos;t try to sell it.</Notice>
                    <ul className="tc-choices" style={{ marginTop: 8 }}>{spam.map((h) => <Row key={h.mint} h={h} pnl={false} />)}</ul>
                  </details>
                )}
              </>
            )}
          </>
        )}
        <Attribution />
      </main>
    </Shell>
  );
}
