import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Verdict } from '@/lib/types';
import { SearchField } from './SearchField';

/** Page frame: aura (neutral or verdict-coloured), brand, and the compact search field. */
export function Shell({ children, level, query = '' }: { children: ReactNode; level?: Verdict['level']; query?: string }) {
  return (
    <div className="tc-aura tc-page" data-level={level}>
      <span className="tc-aura-third" />
      <header className="tc-topbar">
        <Link className="tc-brand" href="/">Second Look</Link>
        <SearchField compact defaultValue={query} />
      </header>
      {children}
    </div>
  );
}
