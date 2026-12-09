import type { ReactNode } from 'react';
import { CautionIcon, ClockIcon, InfoIcon, WarningIcon } from './icons';

const ICON = { info: InfoIcon, busy: ClockIcon, caution: CautionIcon, warning: WarningIcon } as const;

/** `heading` makes the title a page heading, for a notice that is the page's main message; otherwise it is plain text. */
export function Notice({ tone = 'info', title, heading, children }: { tone?: keyof typeof ICON; title: string; heading?: 'h1'; children?: ReactNode }) {
  const Title = heading ?? 'p';
  const Icon = ICON[tone];
  return (
    <div className="sl-notice" data-tone={tone === 'caution' || tone === 'warning' ? tone : undefined} role={tone === 'busy' ? 'status' : undefined}>
      <Icon />
      <div>
        <Title className="sl-notice-title">{title}</Title>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}
