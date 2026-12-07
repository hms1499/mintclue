import { expect, test } from 'vitest';
import { addressDiff } from '@/lib/address';

test('address_diff_lookalike', () => {
  expect(addressDiff('6p6xAAAAGiPN', '6p6xBBBBGiPN')).toEqual({ prefix: 4, suffix: 4, same: false });
});

test('address_diff_identical', () => {
  expect(addressDiff('6p6xGiPN', '6p6xGiPN')).toEqual({ prefix: 8, suffix: 0, same: true });
});

test('address_diff_no_overlap', () => {
  // "aXa" vs "aYa": prefix 1, suffix 1, never counting a character twice
  expect(addressDiff('aXa', 'aYa')).toEqual({ prefix: 1, suffix: 1, same: false });
  expect(addressDiff('ab', 'abb')).toEqual({ prefix: 2, suffix: 0, same: false });
});
