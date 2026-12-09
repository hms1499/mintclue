import { ClockIcon } from './icons';
import { Shell } from './Shell';

/**
 * Loading screen for a check. It lists what is being read, all at once, because the sources really are
 * fetched in parallel; it never claims one finished before another.
 */
export function Checking({ what, reading }: { what: string; reading: string[] }) {
  return (
    <Shell>
      <main className="sl-main">
        <section className="sl-note sl-checking" role="status" aria-live="polite">
          <span className="sl-verdict" data-level="incomplete" data-size="lg"><ClockIcon />Checking</span>
          <p className="sl-finding">{what}</p>
          <ul className="sl-reading">
            {reading.map((r) => <li key={r}>{r}<span className="sl-reading-bar" aria-hidden /></li>)}
          </ul>
          <p className="sl-caveat">Most checks take a few seconds.</p>
        </section>
      </main>
    </Shell>
  );
}
