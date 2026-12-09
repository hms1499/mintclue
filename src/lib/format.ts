/** "$4,422", "$4.3M", "$0.73": compact from 100,000, whole dollars from 1, two significant digits below. */
export function formatUsd(n: number): string {
  const a = Math.abs(n);
  const opts: Intl.NumberFormatOptions =
    a >= 100_000 ? { notation: 'compact', maximumFractionDigits: 1 } : a >= 1 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: 2 };
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', ...opts }).format(n);
}

/** How long ago, in the largest whole unit that reads naturally: "5 h", "3 days", "11 mo", "2 yr". */
export function ageText(ms: number): string {
  const h = Math.max(0, Math.floor(ms / 3_600_000));
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  if (d < 60) return `${d} ${d === 1 ? 'day' : 'days'}`;
  const mo = Math.floor(d / 30.44);
  return mo < 24 ? `${mo} mo` : `${Math.floor(mo / 12)} yr`;
}

export function tokenInitial(text: string): string {
  return text.match(/^./u)?.[0].toWellFormed().toUpperCase() ?? '?';
}

export function shortText(text: string, limit: number): string {
  const characters = [...text];
  return characters.length > limit ? `${characters.slice(0, limit - 1).join('')}…` : text;
}
