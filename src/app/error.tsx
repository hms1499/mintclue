'use client';
import { Examples } from '@/components/Examples';
import { SearchField } from '@/components/SearchField';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="tc-aura tc-page">
      <span className="tc-aura-third" />
      <main className="tc-narrow">
        <h1>Something went wrong — try again</h1>
        <p>We couldn&apos;t load this right now. It is usually a short hiccup with a data source.</p>
        <div><button className="tc-btn tc-btn-primary" type="button" onClick={reset}>Try again</button></div>
        <SearchField />
        <Examples />
      </main>
    </div>
  );
}
