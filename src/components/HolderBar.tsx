import type { Distribution } from '@/lib/types';

const pctText = (n: number) => `${n >= 10 ? Math.round(n) : n.toFixed(1)}%`;

/** Who holds the token: four segments, the holder count, and context for listed tokens. */
export function HolderBar({ distribution, holdersCount, listed }: { distribution: Distribution; holdersCount: number | null; listed: boolean }) {
  const { top10, next10, next20, rest } = distribution;
  const parts = [
    { label: 'Top 10', value: top10 },
    { label: 'Next 10', value: next10 },
    { label: 'Next 20', value: next20 },
    { label: 'Everyone else', value: rest },
  ].filter((p): p is { label: string; value: number } => p.value !== null);
  return (
    <div className="sl-holders">
      <div className="sl-holders-bar" aria-hidden>
        {parts.map((p) => <i key={p.label} style={{ width: `${Math.max(p.value, 0.5)}%` }} />)}
      </div>
      <div className="sl-holders-legend">
        {parts.map((p) => <span key={p.label}>{p.label}: {pctText(p.value)}</span>)}
        {holdersCount !== null && <span>{holdersCount.toLocaleString('en-US')} holders</span>}
      </div>
      {listed && top10 > 50 && (
        <p className="sl-holders-why">
          <strong>Why this isn&apos;t a warning.</strong> For a listed token, the biggest wallets are usually team, treasury or exchange wallets. A new, unlisted token with the same split would get a Warning.
        </p>
      )}
    </div>
  );
}
