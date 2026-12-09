import type { Metadata } from 'next';
import { Examples } from '@/components/Examples';
import { SearchField } from '@/components/SearchField';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = { title: 'Page not found — MintClue' };

export default function NotFound() {
  return (
    <Shell search={false}>
      <main className="sl-main">
        <h1 className="sl-h1">Nothing here <span>That page doesn&apos;t exist. Paste a token address, a ticker or a link below.</span></h1>
        <SearchField size="lg" />
        <Examples />
      </main>
    </Shell>
  );
}
