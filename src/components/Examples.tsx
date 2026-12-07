import Link from 'next/link';

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const PUMP_LINK = 'https://pump.fun/coin/31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump';

export function Examples({ label = 'Try' }: { label?: string }) {
  const q = (v: string) => `/check?q=${encodeURIComponent(v)}`;
  return (
    <div className="tc-chips">
      <span className="tc-muted" style={{ fontSize: 14 }}>{label}</span>
      <Link className="tc-chip" href={q('$TRUMP')}>$TRUMP</Link>
      <Link className="tc-chip" href={q(PUMP_LINK)}>pump.fun link</Link>
      <Link className="tc-chip tc-chip-address" href={q(USDC)} aria-label={`USDC address ${USDC}`}>EPjF…Dt1v</Link>
    </div>
  );
}
