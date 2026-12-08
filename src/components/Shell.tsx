import Link from 'next/link';
import type { ReactNode } from 'react';
import { Attribution } from './Attribution';
import { ExternalLink } from './ExternalLink';
import { BrandMark } from './icons';
import { SearchField } from './SearchField';

/** Page frame: brand, nav and the global search on the top bar, then the page, then the footer. */
export function Shell({ children, query = '', search = true }: { children: ReactNode; query?: string; search?: boolean }) {
  return (
    <div className="sl-page">
      <header className="sl-topbar">
        <Link className="sl-brand" href="/"><BrandMark />MintClue</Link>
        <nav aria-label="Main" className="sl-nav">
          <Link href="/#how">How it works</Link>
          <Link href="/#faq">Questions</Link>
        </nav>
        {search && <div className="sl-search-slot"><SearchField defaultValue={query} tone="bar" /></div>}
      </header>
      {children}
      <footer className="sl-sitefooter">
        <Attribution />
        <span>No wallet connection. No trading. No sign-up.</span>
        <ExternalLink href="https://github.com/hms1499/solana-second-look">Source on GitHub</ExternalLink>
      </footer>
    </div>
  );
}
