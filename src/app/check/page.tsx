import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { BlueprintArt } from '@/components/BlueprintArt';
import { ChoiceList } from '@/components/ChoiceList';
import { Examples } from '@/components/Examples';
import { ExternalLink } from '@/components/ExternalLink';
import { Notice } from '@/components/Notice';
import { SearchField } from '@/components/SearchField';
import { Shell } from '@/components/Shell';
import { checkRate } from '@/lib/ratelimit';
import { carry } from '@/lib/input/classify';
import { resolveQuery } from '@/lib/resolve';
import type { Resolution } from '@/lib/types';

export const metadata: Metadata = { title: 'Check a token — MintClue', robots: { index: false } };

type Explain = Extract<Resolution, { type: 'explain' }>;
const ONLY_SOLANA = 'MintClue only checks Solana tokens.';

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
      return { title: 'This is an Ethereum-style address (0x…)', body: `${ONLY_SOLANA} If the token also exists on Solana, search its name or ticker here. In a Solana wallet, open the token and copy the address from its details.` };
    case 'btc_address':
      return { title: 'This is a Bitcoin address', body: `${ONLY_SOLANA} A Bitcoin address holds bitcoin; it is not a token.` };
    case 'tron_address':
      return { title: 'This is a Tron address', body: `${ONLY_SOLANA} If the token also exists on Solana, search its name or ticker here.` };
    case 'unknown_link':
      return { title: `We don't open links from ${r.detail}`, body: "Never connect your wallet to a site someone sent you. Paste the token's address instead.", tone: 'warning' };
    case 'nft':
      return { title: 'This is an NFT', body: 'MintClue checks tokens, not NFTs.' };
    case 'no_match':
      return { title: `No token found for “${q}”`, body: 'Check the spelling, or paste the token address or the link you were sent.' };
    case 'non_solana_coin':
      return { title: `${r.detail} is not a Solana token`, body: r.solanaVersions?.length ? 'These versions of it trade on Solana and are listed on CoinGecko:' : 'We found no version of it listed on Solana.' };
    case 'busy':
      return { title: `Busy. Try again in ${r.retryAfterSec ?? 30} seconds`, body: 'Many people are checking tokens right now.', tone: 'busy' };
  }
}

export default async function CheckPage({ searchParams }: PageProps<'/check'>) {
  const raw = (await searchParams).q;
  const q = typeof raw === 'string' ? raw : '';

  const rate = await checkRate(await headers());
  const r: Resolution = rate.ok ? await resolveQuery(q) : { type: 'explain', code: 'busy', retryAfterSec: rate.retryAfterSec };
  // Carry the input along so the result can say what was searched or pasted.
  if (r.type === 'token') {
    const carried = carry(q, r.mint);
    redirect(carried ? `/t/${r.mint}?q=${encodeURIComponent(carried)}` : `/t/${r.mint}`);
  }
  if (r.type === 'wallet') redirect(`/w/${r.address}`);

  const e = r.type === 'explain' ? explain(r, q.trim()) : null;
  return (
    <Shell query={q}>
      <main className="sl-main">
        {e?.inputError && <SearchField defaultValue={q} size="lg" error={`${e.title}. ${e.body}`} />}
        {r.type === 'choices' && (
          <>
            <h1 className="sl-h1">Which one did you mean?</h1>
            <p className="sl-muted" style={{ margin: 0 }}>Several tokens use the name “{r.query}”.</p>
            <ChoiceList query={r.query} listed={r.listed} unlisted={r.unlisted} />
          </>
        )}
        {e && !e.inputError && (
          <>
            {r.type === 'explain' && r.code === 'no_match' && <BlueprintArt />}
            <Notice tone={e.tone ?? 'info'} title={e.title} heading="h1">{e.body}</Notice>
            {r.type === 'explain' && r.code === 'tx_signature' && r.detail && (
              <p style={{ margin: 0 }}><ExternalLink href={`https://solscan.io/tx/${r.detail}`}>See this transaction on Solscan</ExternalLink></p>
            )}
            {r.type === 'explain' && (r.solanaVersions?.length || r.unlisted?.length) ? <ChoiceList query={r.detail ?? q} listed={r.solanaVersions ?? []} unlisted={r.unlisted ?? []} /> : null}
          </>
        )}
        {(e || r.type === 'choices') && <Examples label="Or try" />}
      </main>
    </Shell>
  );
}
