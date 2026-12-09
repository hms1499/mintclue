import type { Verdict } from '@/lib/types';
import { VERDICT_LABEL } from '@/lib/summary';
import { VERDICT_ICON } from './icons';

type Level = Verdict['level'] | 'incomplete';
const STEPS = ['ok', 'caution', 'warning'] as const;

/**
 * Small: a tag (solid shape + word on the tint, hairline in the verdict hue) for lists and cards.
 * `lg`: the result's verdict moment, all three steps on one hairline strip with this token's step filled,
 * so a newcomer sees where it sits. An incomplete check has no step, so it stays a large tag.
 */
export function VerdictBadge({ level, size }: { level: Level; size?: 'lg' }) {
  if (size === 'lg' && level !== 'incomplete') {
    return (
      <span className="sl-scale">
        <span className="sl-sr">Verdict: {VERDICT_LABEL[level]}</span>
        {STEPS.map((step) => {
          const Icon = VERDICT_ICON[step];
          return (
            <span key={step} className="sl-scale-step" data-level={step} data-on={step === level || undefined} aria-hidden>
              {step === level && <Icon />}{VERDICT_LABEL[step]}
            </span>
          );
        })}
      </span>
    );
  }
  const Icon = VERDICT_ICON[level];
  return (
    <span className="sl-verdict" data-level={level} data-size={size}>
      <Icon />
      {VERDICT_LABEL[level]}
    </span>
  );
}
