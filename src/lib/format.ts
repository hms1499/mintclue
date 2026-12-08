/** "$4,422", "$4.3M", "$0.73": compact from 100,000, whole dollars from 1, two significant digits below. */
export function formatUsd(n: number): string {
  const a = Math.abs(n);
  const opts: Intl.NumberFormatOptions =
    a >= 100_000 ? { notation: 'compact', maximumFractionDigits: 1 } : a >= 1 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: 2 };
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', ...opts }).format(n);
}

export function tokenInitial(text: string): string {
  return text.match(/^./u)?.[0].toWellFormed().toUpperCase() ?? '?';
}

export function shortText(text: string, limit: number): string {
  const characters = [...text];
  return characters.length > limit ? `${characters.slice(0, limit - 1).join('')}…` : text;
}
