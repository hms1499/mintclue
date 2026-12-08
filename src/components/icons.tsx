// Inline icons from the design system: 20px grid, 1.5px stroke, currentColor.
const p = { viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true } as const;

export const BrandMark = ({ size = 22 }: { size?: number }) => (
  <svg {...p} width={size} height={size} strokeWidth="1.65">
    <circle cx="7.4" cy="7.4" r="5.65" stroke="#1F1D2B" />
    <circle cx="12.6" cy="12.6" r="5.65" stroke="#5A3FD0" />
  </svg>
);

export const OkIcon = () => (
  <svg {...p}><circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" /><path d="M6.5 10.2l2.3 2.3 4.7-4.9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const CautionIcon = () => (
  <svg {...p}><path d="M10 1.8l8.2 8.2-8.2 8.2L1.8 10z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="M10 6v4.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" /><circle cx="10" cy="13.6" r="1.05" fill="currentColor" /></svg>
);
export const WarningIcon = () => (
  <svg {...p}><path d="M10 2.2l8.3 14.6H1.7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="M10 7.4v4.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" /><circle cx="10" cy="14.3" r="1.05" fill="currentColor" /></svg>
);
export const InfoIcon = () => (
  <svg {...p}><circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" /><path d="M10 9v5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" /><circle cx="10" cy="6.3" r="1.05" fill="currentColor" /></svg>
);
export const ClockIcon = () => (
  <svg {...p}><circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" /><path d="M10 5.5V10l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
);
export const CopyIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden><rect x="5.25" y="5.25" width="8.5" height="8.5" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M10.75 5.25V4a1.75 1.75 0 00-1.75-1.75H4A1.75 1.75 0 002.25 4v5c0 .97.78 1.75 1.75 1.75h1.25" stroke="currentColor" strokeWidth="1.3" /></svg>
);

export const SEVERITY_ICON = { ok: OkIcon, caution: CautionIcon, warning: WarningIcon, info: InfoIcon } as const;
