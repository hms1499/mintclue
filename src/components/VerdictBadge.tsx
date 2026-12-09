import type { Verdict } from '@/lib/types';
import { VERDICT_LABEL } from '@/lib/summary';
import { SEVERITY_ICON } from './icons';

/** `lg` is the result frame's verdict moment; lists and the home page use the default size. */
export function VerdictBadge({ level, size }: { level: Verdict['level'] | 'incomplete'; size?: 'lg' }) {
  const Icon = SEVERITY_ICON[level === 'incomplete' ? 'info' : level];
  return (
    <span className="sl-verdict" data-level={level} data-size={size}>
      <Icon />
      {VERDICT_LABEL[level]}
    </span>
  );
}
