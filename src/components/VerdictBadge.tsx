import type { Verdict } from '@/lib/types';
import { VERDICT_LABEL } from '@/lib/summary';
import { SEVERITY_ICON } from './icons';

export function VerdictBadge({ level }: { level: Verdict['level'] | 'incomplete' }) {
  const Icon = SEVERITY_ICON[level === 'incomplete' ? 'info' : level];
  return (
    <span className="sl-verdict" data-level={level}>
      <Icon />
      {VERDICT_LABEL[level]}
    </span>
  );
}
