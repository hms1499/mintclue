import { ClockIcon } from './icons';
import { Shell } from './Shell';

/** Loading screen for a check: the result frame's shape, saying what is being read. */
export function Checking({ what }: { what: string }) {
  return (
    <Shell>
      <main className="sl-main">
        <section className="sl-note sl-checking" role="status" aria-live="polite">
          <span className="sl-verdict" data-level="incomplete" data-size="lg"><ClockIcon />Checking</span>
          <p className="sl-finding">{what}</p>
          <p className="sl-caveat">Most checks take a few seconds.</p>
          <div className="sl-checking-rows" aria-hidden><i /><i /><i /></div>
        </section>
      </main>
    </Shell>
  );
}
