import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Attribution } from '@/components/Attribution';
import { ChoiceList } from '@/components/ChoiceList';
import { Examples } from '@/components/Examples';
import { Notice } from '@/components/Notice';
import { SearchField } from '@/components/SearchField';
import { checkRate } from '@/lib/ratelimit';
import { resolveQuery } from '@/lib/resolve';
import type { Resolution } from '@/lib/types';

export const metadata: Metadata = { title: 'Check a token — Second Look', robots: { index: false } };

type Explain = Extract<Resolution, { type: 'explain' }>;
const ONLY_SOLANA = 'Second Look only checks Solana tokens.';

function explain(r: Explain, q: string): { title: string; body: string; tone?: 'busy' | 'warning'; inputError?: boolean } {
  switch (r.code) {
    case 'empty':
      return { title: 'Paste something first', body: 'A token address, a ticker like $TRUMP, or a link.', inputError: true };
    case 'too_long':
      return { title: 'That is longer than any address or link we check', body: 'Paste just the address, ticker or link (up to 200 characters).', inputError: true };
    case 'invalid_chars':
      return { title: 'That has characters an address or ticker cannot contain', body: 'Paste just the address, ticker or link.', inputError: true };
    case 'tx_signature':
      return { title: 'This is a transaction, not a token', body: 'Paste the address of the token itself.' };
    case 'evm_address':
      return { title: 'This is an Ethereum-style address (0x…)', body: `${ONLY_SOLANA} Look for the token's Solana address instead.` };
    case 'btc_address':
      return { title: 'This is a Bitcoin address', body: `${ONLY_SOLANA} A Bitcoin address holds bitcoin; it is not a token.` };
    case 'tron_address':
      return { title: 'This is a Tron address', body: `${ONLY_SOLANA} Look for the token's Solana address instead.` };
    case 'unknown_link':
      return { title: `We don't open links from ${r.detail}`, body: "Never connect your wallet to a site someone sent you. Paste the token's address instead.", tone: 'warning' };
    case 'nft':
      return { title: 'This is an NFT', body: 'Second Look checks tokens, not NFTs.' };
    case 'no_match':
      return { title: `No token found for “${q}”`, body: 'Check the spelling, or paste the token address or the link you were sent.' };
    case 'non_solana_coin':
      return { title: `${r.detail} is not a Solana token`, body: r.solanaVersions?.length ? 'These versions of it trade on Solana and are listed on CoinGecko:' : 'We found no version of it listed on Solana.' };
    case 'busy':
      return { title: `Busy — try again in ${r.retryAfterSec ?? 30} seconds`, body: 'Many people are checking tokens right now.', tone: 'busy' };
  }
}

export default async function CheckPage({ searchParams }: PageProps<'/check'>) {
  const raw = (await searchParams).q;
  const q = typeof raw === 'string' ? raw : '';

  const rate = await checkRate(await headers());
  const r: Resolution = rate.ok ? await resolveQuery(q) : { type: 'explain', code: 'busy', retryAfterSec: rate.retryAfterSec };
  if (r.type === 'token') redirect(`/t/${r.mint}`);
  if (r.type === 'wallet') redirect(`/w/${r.address}`);

  const e = r.type === 'explain' ? explain(r, q.trim()) : null;
  return (
    <div className="tc-aura tc-page">
      <span className="tc-aura-third" />
      <main className="tc-narrow">
        <Link className="tc-brand" href="/" style={{ fontWeight: 700, fontSize: 18, color: 'var(--ink)', textDecoration: 'none' }}>Second Look</Link>
        <SearchField defaultValue={q} error={e?.inputError ? `${e.title} — ${e.body}` : undefined} />
        {r.type === 'choices' && (
          <>
            <h1>Which one did you mean?</h1>
            <p className="tc-muted" style={{ margin: 0 }}>Several tokens use the name “{r.query}”. Pick the one you were sent — check the address matches.</p>
            <ChoiceList query={r.query} listed={r.listed} unlisted={r.unlisted} />
          </>
        )}
        {e && !e.inputError && (
          <>
            <Notice tone={e.tone ?? 'info'} title={e.title}>{e.body}</Notice>
            {r.type === 'explain' && r.code === 'tx_signature' && r.detail && (
              <p style={{ margin: 0 }}><a href={`https://solscan.io/tx/${r.detail}`} rel="noreferrer">See this transaction on Solscan</a></p>
            )}
            {r.type === 'explain' && r.solanaVersions && r.solanaVersions.length > 0 && <ChoiceList query={r.detail ?? q} listed={r.solanaVersions} unlisted={[]} />}
          </>
        )}
        {(e || r.type === 'choices') && <Examples label="Or try" />}
        <Attribution />
      </main>
    </div>
  );
}
