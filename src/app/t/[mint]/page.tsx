import type { Metadata } from 'next';
import { isAddress } from '@solana/kit';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { Shell } from '@/components/Shell';
import { TokenResult } from '@/components/TokenResult';
import { buildTokenReport } from '@/lib/report';
import { readAccount } from '@/lib/solana';
import { VERDICT_LABEL } from '@/lib/summary';

// ISR: rendered on first visit, served from the CDN, refreshed at most once a minute.
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

const load = cache(async (mint: string) => {
  if (!isAddress(mint)) notFound();
  const account = readAccount(mint);
  const acc = (await account.catch(() => null))?.value;
  if (acc?.kind === 'token_account') redirect(`/t/${acc.mint}`);
  if (acc?.kind === 'wallet') redirect(`/w/${mint}`);
  if (acc?.kind === 'other' || (acc?.kind === 'mint' && acc.isNft)) redirect(`/check?q=${mint}`);
  return buildTokenReport(mint, account);
});

export async function generateMetadata({ params }: PageProps<'/t/[mint]'>): Promise<Metadata> {
  const { mint } = await params;
  if (!isAddress(mint)) return { title: 'Second Look' };
  const r = await load(mint);
  const name = r.facts.symbol || r.facts.name || `${mint.slice(0, 4)}…${mint.slice(-4)}`;
  const level = VERDICT_LABEL[r.verdict?.level ?? 'incomplete'];
  return { title: `${name} — Second Look`, description: [`${level}.`, r.finding, r.coverageNote].filter(Boolean).join(' ') };
}

export default async function TokenPage({ params }: PageProps<'/t/[mint]'>) {
  const { mint } = await params;
  const report = await load(mint);
  return (
    <Shell>
      <TokenResult report={report} />
    </Shell>
  );
}
