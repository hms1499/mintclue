import { Examples } from '@/components/Examples';
import { Shell } from '@/components/Shell';

export default function NotFound() {
  return (
    <Shell>
      <main className="tc-narrow">
        <h1>Nothing here</h1>
        <p>That page doesn&apos;t exist. Paste a token address, a ticker or a link in the box above.</p>
        <Examples />
      </main>
    </Shell>
  );
}
