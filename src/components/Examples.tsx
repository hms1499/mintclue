import Link from 'next/link';

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const PUMP_LINK = 'https://pump.fun/coin/31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump';

export function Examples({ label = 'Try', children }: { label?: string; children?: React.ReactNode }) {
  const q = (v: string) => `/check?q=${encodeURIComponent(v)}`;
  return (
    <div className="sl-chips">
      <span className="sl-muted" style={{ fontSize: 13 }}>{label}</span>
      <Link className="sl-chip" href={q('$TRUMP')}>$TRUMP</Link>
      <Link className="sl-chip" href={q(PUMP_LINK)}>pump.fun link</Link>
      <Link className="sl-chip sl-chip-address" href={q(USDC)} aria-label={`USDC address ${USDC}`}>EPjF…Dt1v</Link>
      {children}
    </div>
  );
}
