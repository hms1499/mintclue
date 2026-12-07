import { Examples } from '@/components/Examples';
import { Shell } from '@/components/Shell';

export default function NotFound() {
  return (
    <Shell>
      <main className="sl-main" data-width="narrow">
        <h1 className="sl-h1">Nothing here</h1>
        <p style={{ margin: 0 }}>That page doesn&apos;t exist. Paste a token address, a ticker or a link in the search box.</p>
        <Examples />
      </main>
    </Shell>
  );
}
