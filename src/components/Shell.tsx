import Link from 'next/link';
import type { ReactNode } from 'react';
import { Attribution } from './Attribution';
import { SearchField } from './SearchField';

/** The brand mark: two overlapping squares, a first look and a second one. */
function Mark() {
  return (
    <svg className="sl-seal" viewBox="0 0 20 20" aria-hidden>
      <rect x="2" y="2" width="11" height="11" />
      <rect x="7" y="7" width="11" height="11" className="sl-seal-second" />
    </svg>
  );
}

/** Page frame: brand, nav and the global search on the top bar, then the page, then the footer. */
export function Shell({ children, query = '', search = true }: { children: ReactNode; query?: string; search?: boolean }) {
  return (
    <div className="sl-page">
      <header className="sl-topbar">
        <Link className="sl-brand" href="/"><Mark />Second Look</Link>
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
        <a href="https://github.com/hms1499/solana-second-look">Source on GitHub</a>
      </footer>
    </div>
  );
}
