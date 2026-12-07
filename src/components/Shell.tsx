import Link from 'next/link';
import type { ReactNode } from 'react';
import { SearchField } from './SearchField';

/** Page frame: brand and the global search in the top bar, then the page. */
export function Shell({ children, query = '' }: { children: ReactNode; query?: string }) {
  return (
    <div className="sl-page">
      <header className="sl-topbar">
        <Link className="sl-brand" href="/">Second Look</Link>
        <div className="sl-search-slot"><SearchField defaultValue={query} /></div>
      </header>
      {children}
    </div>
  );
}
