'use client';
import { BlueprintArt } from '@/components/BlueprintArt';
import { Examples } from '@/components/Examples';
import { RefreshIcon } from '@/components/icons';
import { SearchField } from '@/components/SearchField';
import { Shell } from '@/components/Shell';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Shell search={false}>
      <main className="sl-main">
        <BlueprintArt mark="!" />
        <h1 className="sl-h1">Something went wrong. Try again.</h1>
        <p style={{ margin: 0 }}>We couldn&apos;t load this right now. It is usually a short hiccup with a data source.</p>
        <div><button className="sl-btn sl-btn-primary" type="button" onClick={reset}><RefreshIcon />Try again</button></div>
        <SearchField size="lg" />
        <Examples />
      </main>
    </Shell>
  );
}
