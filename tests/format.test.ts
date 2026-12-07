import { expect, test } from 'vitest';
import { formatUsd } from '@/lib/format';

test('format_usd_cases', () => {
  expect(formatUsd(4422)).toBe('$4,422');
  expect(formatUsd(1500)).toBe('$1,500');
  expect(formatUsd(4_250_000)).toBe('$4.3M');
  expect(formatUsd(0.73)).toBe('$0.73');
  expect(formatUsd(761_606)).toBe('$761.6K');
});
