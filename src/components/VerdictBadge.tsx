import type { Verdict } from '@/lib/types';
import { SEVERITY_ICON } from './icons';

const WORD = { ok: 'OK', caution: 'Caution', warning: 'Warning' } as const;

export function VerdictBadge({ level }: { level: Verdict['level'] }) {
  const Icon = SEVERITY_ICON[level];
  return (
    <span className="sl-verdict" data-level={level}>
      <Icon />
      {WORD[level]}
    </span>
  );
}
