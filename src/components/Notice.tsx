import type { ReactNode } from 'react';
import { CautionIcon, ClockIcon, InfoIcon, WarningIcon } from './icons';

const ICON = { info: InfoIcon, busy: ClockIcon, caution: CautionIcon, warning: WarningIcon } as const;

export function Notice({ tone = 'info', title, children }: { tone?: keyof typeof ICON; title: string; children?: ReactNode }) {
  const Icon = ICON[tone];
  return (
    <div className="sl-notice" data-tone={tone === 'caution' || tone === 'warning' ? tone : undefined} role={tone === 'busy' ? 'status' : undefined}>
      <Icon />
      <div>
        <h4>{title}</h4>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}
