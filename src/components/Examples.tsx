import Link from 'next/link';
import type { Logos } from '@/lib/home';
import { LinkIcon } from './icons';

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const PUMP_LINK = 'https://pump.fun/coin/31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump';

/** A token logo inside a chip, when the home page has one; decorative, the chip text names the token. */
export function ChipLogo({ src }: { src?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- CoinGecko CDN images as-is
  return src ? <img className="sl-chip-logo" src={src} alt="" width={18} height={18} /> : null;
}

export function Examples({ label = 'Try', logos = {}, children }: { label?: string; logos?: Logos; children?: React.ReactNode }) {
  const q = (v: string) => `/check?q=${encodeURIComponent(v)}`;
  return (
    <div className="sl-chips">
      <span style={{ fontSize: 14 }}>{label}</span>
      <Link className="sl-chip" href={q('$TRUMP')}><ChipLogo src={logos['official-trump']} />$TRUMP</Link>
      <Link className="sl-chip" href={q(PUMP_LINK)}><LinkIcon />pump.fun link</Link>
      <Link className="sl-chip" href={q(USDC)} aria-label={`USDC address ${USDC}`}><ChipLogo src={logos['usd-coin']} />USDC address</Link>
      {children}
    </div>
  );
}
