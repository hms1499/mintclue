'use client';
import Link from 'next/link';
import { Examples } from '@/components/Examples';
import { SearchField } from '@/components/SearchField';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="sl-page">
      <header className="sl-topbar"><Link className="sl-brand" href="/">Second Look</Link></header>
      <main className="sl-main" data-width="narrow">
        <h1 className="sl-h1">Something went wrong. Try again.</h1>
        <p style={{ margin: 0 }}>We couldn&apos;t load this right now. It is usually a short hiccup with a data source.</p>
        <div><button className="sl-btn sl-btn-primary" type="button" onClick={reset}>Try again</button></div>
        <SearchField />
        <Examples />
      </main>
    </div>
  );
}
