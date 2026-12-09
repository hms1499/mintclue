import { expect, test } from 'vitest';
import { ageText, formatUsd, shortText, tokenInitial } from '@/lib/format';

test('format_usd_cases', () => {
  expect(formatUsd(4422)).toBe('$4,422');
  expect(formatUsd(1500)).toBe('$1,500');
  expect(formatUsd(4_250_000)).toBe('$4.3M');
  expect(formatUsd(0.73)).toBe('$0.73');
  expect(formatUsd(761_606)).toBe('$761.6K');
});

test('token initials preserve a full Unicode character', () => {
  expect(tokenInitial('🧪Lab')).toBe('🧪');
  expect(tokenInitial('bonk')).toBe('B');
  expect(tokenInitial('')).toBe('?');
  expect(shortText('🧪Lab', 3)).toBe('🧪L…');
});

test('age_text_units', () => {
  const H = 3_600_000;
  expect(ageText(5 * H)).toBe('5 h');
  expect(ageText(24 * H)).toBe('1 day');
  expect(ageText(59 * 24 * H)).toBe('59 days');
  expect(ageText(330 * 24 * H)).toBe('10 mo');
  expect(ageText(800 * 24 * H)).toBe('2 yr');
  expect(ageText(-H)).toBe('0 h');
});
