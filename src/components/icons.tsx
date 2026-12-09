// Inline icons from the design system: 20px grid, 1.5px stroke, currentColor.
const p = { viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true } as const;
const outline = { ...p, className: 'sl-icon', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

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
  <svg {...outline}><rect x="7" y="7" width="10" height="10" rx="2" /><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" /></svg>
);
export const SearchIcon = () => (
  <svg {...outline}><circle cx="8.5" cy="8.5" r="5.5" /><path d="m12.4 12.4 4.1 4.1" /></svg>
);
export const LinkIcon = () => (
  <svg {...outline}><path d="m8 12 4-4M6.5 8.2 4.4 10.3a3.75 3.75 0 0 0 5.3 5.3l2.1-2.1m-3.6-7 2.1-2.1a3.75 3.75 0 0 1 5.3 5.3l-2.1 2.1" /></svg>
);
export const CheckIcon = () => (
  <svg {...outline}><path d="m4 10 4 4 8-8" /></svg>
);
export const ExternalLinkIcon = () => (
  <svg {...outline}><path d="M11 3.5h5.5V9m0-5.5-7 7M8 5.5H5a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 5 16.5h8a1.5 1.5 0 0 0 1.5-1.5v-3" /></svg>
);
export const ArrowRightIcon = () => (
  <svg {...outline}><path d="M4 10h12m-5-5 5 5-5 5" /></svg>
);
export const ChevronRightIcon = () => (
  <svg {...outline}><path d="m8 5 5 5-5 5" /></svg>
);
export const RefreshIcon = () => (
  <svg {...outline}><path d="M16.5 4v4h-4m3.9 0a6.5 6.5 0 1 0-.3 4.9" /></svg>
);
export const ActivityIcon = () => (
  <svg {...outline}><path d="M2.5 10h3l2.2-5.5 3.1 11 2.4-5.5h4.3" /></svg>
);
export const UsersIcon = () => (
  <svg {...outline}><circle cx="8" cy="6.5" r="2.75" /><path d="M2.5 16v-1.5a3 3 0 0 1 3-3h5a3 3 0 0 1 3 3V16M13 4a2.75 2.75 0 0 1 0 5.5m2 2a3 3 0 0 1 2.5 3V16" /></svg>
);
export const WalletIcon = () => (
  <svg {...outline}><path d="M17 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2m-3-4h3v4h-3a2 2 0 0 1 0-4Z" /><circle cx="14" cy="10" r="0.5" stroke="none" fill="currentColor" /></svg>
);

// Solid verdict shapes: the same circle / diamond / triangle, filled, the mark knocked out in white.
const knock = { stroke: '#fff', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
const solid = { ...p, className: 'sl-icon-solid' } as const;
export const OkSolid = () => (
  <svg {...solid}><circle cx="10" cy="10" r="9" fill="currentColor" /><path d="M6.3 10.3l2.4 2.4 5-5.1" {...knock} /></svg>
);
export const CautionSolid = () => (
  <svg {...solid}><path d="M10 .9l9.1 9.1-9.1 9.1L.9 10z" fill="currentColor" /><path d="M10 5.9v4.6" {...knock} /><circle cx="10" cy="13.7" r="1.1" fill="#fff" /></svg>
);
export const WarningSolid = () => (
  <svg {...solid}><path d="M10 1.4l9.2 16.2H.8z" fill="currentColor" /><path d="M10 7.3v4.4" {...knock} /><circle cx="10" cy="14.6" r="1.1" fill="#fff" /></svg>
);
export const InfoSolid = () => (
  <svg {...solid}><circle cx="10" cy="10" r="9" fill="currentColor" /><path d="M10 9v5" {...knock} /><circle cx="10" cy="6.2" r="1.1" fill="#fff" /></svg>
);
export const VERDICT_ICON = { ok: OkSolid, caution: CautionSolid, warning: WarningSolid, incomplete: InfoSolid } as const;

export const SEVERITY_ICON = { ok: OkIcon, caution: CautionIcon, warning: WarningIcon, info: InfoIcon } as const;
