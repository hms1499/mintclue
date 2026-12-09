'use client';
import Link from 'next/link';
import { useState } from 'react';
import { tokenInitial } from '@/lib/format';
import type { PoolRow } from '@/lib/types';

const ends = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

function Pill({ r }: { r: PoolRow }) {
  return (
    <li>
      <Link className="sl-pill" href={`/t/${r.address}`}>
        {r.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- CoinGecko CDN images as-is
          <img className="sl-logo" src={r.imageUrl} alt="" width={32} height={32} loading="lazy" />
        ) : <span className="sl-logo" aria-hidden>{tokenInitial(r.symbol || r.name)}</span>}
        <span>
          <strong>{r.name}</strong>
          <small><span className="sl-mono">{ends(r.address)}</span> · {r.listed ? 'Listed' : 'Not listed'}</small>
        </span>
      </Link>
    </li>
  );
}

/** Two rows of live tokens drifting in opposite directions. Paused on hover, on focus, by the button, or by reduced motion. */
export function TokenStrip({ rows }: { rows: PoolRow[] }) {
  const [paused, setPaused] = useState(false);
  const half = Math.ceil(rows.length / 2);
  const lines = [rows.slice(0, half), rows.slice(half)].filter((l) => l.length > 0);
  return (
    <div className="sl-strip" data-paused={paused || undefined}>
      {lines.map((line, i) => (
        <div key={i} className="sl-strip-line" data-reverse={i % 2 === 1 || undefined}>
          {/* The list runs twice so the loop is seamless; the copy is hidden from assistive tech and the tab order. */}
          <ul className="sl-strip-track">
            {line.map((r) => <Pill key={r.address} r={r} />)}
          </ul>
          <ul className="sl-strip-track" aria-hidden inert>
            {line.map((r) => <Pill key={r.address} r={r} />)}
          </ul>
        </div>
      ))}
      <button className="sl-linkbtn sl-strip-toggle" type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
        {paused ? 'Play' : 'Pause'} the moving list
      </button>
    </div>
  );
}
