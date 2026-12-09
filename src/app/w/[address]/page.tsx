import type { Metadata } from 'next';
import Link from 'next/link';
import { isAddress } from '@solana/kit';
import { notFound, redirect } from 'next/navigation';
import { LISTED_CAVEAT, short } from '@/components/ChoiceList';
import { CopyButton } from '@/components/CopyButton';
import { DisclosureSummary } from '@/components/DisclosureSummary';
import { HelpfulVote } from '@/components/HelpfulVote';
import { WalletIcon } from '@/components/icons';
import { Money } from '@/components/Money';
import { Notice } from '@/components/Notice';
import { Shell } from '@/components/Shell';
import { BusyError } from '@/lib/cache';
import { tokenInitial } from '@/lib/format';
import { classifyAccount } from '@/lib/solana';
import { buildWalletReport, type Holding } from '@/lib/wallet';

// A wallet address is sensitive: never indexed, no share image.
export const metadata: Metadata = { title: 'Wallet — MintClue', robots: { index: false, follow: false } };

// Enough to see what matters on a phone; the rest is one tap away.
const SHOWN = 20;

const flagText = (h: Holding) => (h.lookalike ? 'Named like a top coin, but a different token' : 'Unsolicited: a link or no value in its name');

function Row({ h, pnl }: { h: Holding; pnl: boolean }) {
  return (
    <li>
      <Link className="sl-item" href={`/t/${h.mint}`}>
        <span className="sl-logo" aria-hidden>{tokenInitial(h.symbol || h.name)}</span>
        <span>
          <strong>{h.name || short(h.mint)}</strong>
          <small>
            {h.spam || h.lookalike ? flagText(h) : <>{h.symbol}, {h.listed ? 'listed on CoinGecko' : 'not listed'}</>}
            {pnl && h.unrealizedPnlUsd !== null && <>, unrealized <Money usd={h.unrealizedPnlUsd} fx={null} /></>}
          </small>
        </span>
        <span className="sl-item-end">
          <span className="sl-num" style={{ fontWeight: 500 }}>{h.valueUsd !== null ? <Money usd={h.valueUsd} fx={null} /> : '—'}</span>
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
  const flagged = holdings.filter((h) => h.spam || h.lookalike);
  const listedRows = holdings.filter((h) => h.listed && !h.spam && !h.lookalike);
  const unlistedRows = holdings.filter((h) => !h.listed && !h.spam && !h.lookalike);
  const pnl = !!report && !('unavailable' in report) && report.pnlSupported;

  return (
    <Shell>
      <main className="sl-main">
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
                <div className="sl-stat"><dt>Listed value</dt><dd><Money usd={report.listedValueUsd} fx={null} /></dd><small>{report.unlistedValueUsd > 0 ? <>Unlisted <Money usd={report.unlistedValueUsd} fx={null} /> is self-reported and not counted</> : `From CoinGecko${report.stale ? ', a few minutes old' : ''}`}</small></div>
                <div className="sl-stat"><dt>Tokens</dt><dd>{holdings.length}</dd><small>Largest first, up to 200</small></div>
                <div className="sl-stat"><dt>Need a look</dt><dd>{flagged.length ? <a href="#flagged">{flagged.length}</a> : 0}</dd><small>{flagged.length ? 'Listed first, below' : 'None found'}</small></div>
              </dl>
              {flagged.length > 0 && (
                <section className="sl-panel" id="flagged" aria-labelledby="flagged-title">
                  <div className="sl-panel-head"><h2 id="flagged-title">Need a look ({flagged.length})</h2></div>
                  <div className="sl-panel-body">
                    <Notice tone="warning" title="You probably never bought these">Don&apos;t visit links in their names and don&apos;t try to sell them. Leaving them in the wallet does nothing on its own.</Notice>
                  </div>
                  <ul className="sl-list">{flagged.map((h) => <Row key={h.mint} h={h} pnl={false} />)}</ul>
                </section>
              )}
              <section className="sl-panel">
                <div className="sl-panel-head"><h2 className="sl-panel-title"><WalletIcon />Holdings</h2><span className="sl-caveat">{LISTED_CAVEAT}</span></div>
                <ul className="sl-list">{listedRows.slice(0, SHOWN).map((h) => <Row key={h.mint} h={h} pnl={pnl} />)}</ul>
                {listedRows.length > SHOWN && (
                  <details className="sl-details">
                    <DisclosureSummary>{listedRows.length - SHOWN} more listed tokens</DisclosureSummary>
                    <ul className="sl-list">{listedRows.slice(SHOWN).map((h) => <Row key={h.mint} h={h} pnl={pnl} />)}</ul>
                  </details>
                )}
                {unlistedRows.length > 0 && (
                  <details className="sl-details" open={listedRows.length === 0}>
                    <DisclosureSummary>Not listed on CoinGecko ({unlistedRows.length})</DisclosureSummary>
                    <ul className="sl-list">{unlistedRows.map((h) => <Row key={h.mint} h={h} pnl={false} />)}</ul>
                  </details>
                )}
              </section>
              <p className="sl-caveat">Tap a token for its full check.</p>
              <div className="sl-footer"><HelpfulVote mint={address} /></div>
            </>
          )
        )}
      </main>
    </Shell>
  );
}
