import type { Metadata } from 'next';
import { isAddress } from '@solana/kit';
import { notFound, redirect } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { TokenResult } from '@/components/TokenResult';
import { buildTokenReport } from '@/lib/report';
import { classifyAccount } from '@/lib/solana';

// ISR: rendered on first visit, served from the CDN, refreshed at most once a minute.
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

async function load(mint: string) {
  if (!isAddress(mint)) notFound();
  const acc = await classifyAccount(mint);
  if (acc.kind === 'token_account') redirect(`/t/${acc.mint}`);
  if (acc.kind === 'wallet') redirect(`/w/${mint}`);
  if (acc.kind === 'other') redirect(`/check?q=${mint}`);
  if (acc.isNft) redirect(`/check?q=${mint}`);
  return buildTokenReport(mint);
}

export async function generateMetadata({ params }: PageProps<'/t/[mint]'>): Promise<Metadata> {
  const { mint } = await params;
  if (!isAddress(mint)) return { title: 'Second Look' };
  const r = await load(mint);
  const name = r.facts.symbol || r.facts.name || `${mint.slice(0, 4)}…${mint.slice(-4)}`;
  return { title: `${name} — Second Look`, description: r.verdict?.reasons[0]?.text ?? 'What this token is and what its creator can still do.' };
}

export default async function TokenPage({ params }: PageProps<'/t/[mint]'>) {
  const { mint } = await params;
  const report = await load(mint);
  return (
    <Shell level={report.verdict?.level}>
      <TokenResult report={report} />
    </Shell>
  );
}
