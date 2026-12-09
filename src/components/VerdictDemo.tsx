'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Verdict } from '@/lib/types';
import { VerdictBadge } from './VerdictBadge';

type Example = { level: Verdict['level']; label: string; finding: string; href?: string };

// Real outcomes of the current rules; the caution case is described, not pinned to one token that may change.
const EXAMPLES: Example[] = [
  { level: 'ok', label: 'USDC', finding: 'The issuer can still print more and freeze tokens. Issuers of listed stablecoins usually keep these powers.', href: '/t/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
  { level: 'caution', label: 'A token still on pump.fun', finding: 'Still on its launch site, where it trades differently until it moves to a regular pool.' },
  { level: 'warning', label: 'Bonk (a copy)', finding: 'This is not the Bonk listed on CoinGecko.', href: '/t/BonkUg9t46HnxF4erZzmnB4Ae6oEcDS4V66zqUoUhwWY' },
];
const EVERY_MS = 4200;

/** The home "Check any token" card: cycles through the three verdicts so people see the scale move. */
export function VerdictDemo() {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => { if (!document.hidden) setAt((n) => (n + 1) % EXAMPLES.length); }, EVERY_MS);
    return () => clearInterval(id);
  }, [held]);

  const ex = EXAMPLES[at];
  return (
    <div className="sl-demo" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {/* key: remount on change so the scale's reading plays again */}
      <div key={at} className="sl-bento-sample">
        <span className="sl-demo-label">{ex.label}</span>
        <VerdictBadge level={ex.level} size="lg" />
        <span className="sl-bento-finding">{ex.finding}</span>
        {ex.href ? <Link className="sl-linkbtn" href={ex.href}>Open this report</Link> : <span className="sl-source">Example of the launch-site rule.</span>}
      </div>
      <div className="sl-demo-tabs" role="group" aria-label="Example verdicts">
        {EXAMPLES.map((e, i) => (
          <button key={e.level} type="button" className="sl-demo-tab" aria-pressed={i === at} onClick={() => { setAt(i); setHeld(true); }}>
            <VerdictBadge level={e.level} />
          </button>
        ))}
      </div>
    </div>
  );
}
