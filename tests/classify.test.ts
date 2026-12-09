import { describe, expect, test } from 'vitest';
import { carry, classifyInput } from '@/lib/input/classify';

const TRUMP = '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN';
const WBTC = '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh';
const PUMP = '31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump';
const WALLET = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';
const PAIR = '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2';
const SIG = '5UfDuX7WXY18keiz9mZ6zKkY8JyNuLDFz2QycQcr7skRkgVaNmo6tgFbsePRrX5C6crvycJ2A3UJvZSPrDLMNoYY';

describe('classifyInput', () => {
  test('mint_address', () => {
    expect(classifyInput(TRUMP)).toEqual({ kind: 'solana_address', address: TRUMP });
  });

  test('solana_address_starting_with_3', () => {
    expect(classifyInput(WBTC)).toEqual({ kind: 'solana_address', address: WBTC });
    expect(classifyInput('11111111111111111111111111111111')).toEqual({
      kind: 'solana_address',
      address: '11111111111111111111111111111111',
    });
  });

  test('btc_legacy_and_bech32', () => {
    expect(classifyInput('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa')).toEqual({
      kind: 'btc_address',
      address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    });
    expect(classifyInput('bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh')).toEqual({
      kind: 'btc_address',
      address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    });
  });

  test('ticker_strips_dollar', () => {
    expect(classifyInput('  $TRUMP ')).toEqual({ kind: 'text', query: 'TRUMP' });
  });

  test('link_ignores_referrer_in_query', () => {
    expect(classifyInput(`https://pump.fun/coin/${PUMP}?ref=${WALLET}`)).toEqual({
      kind: 'solana_address',
      address: PUMP,
    });
    expect(classifyInput(`dexscreener.com/solana/${PAIR}?maker=${WALLET}`)).toEqual({
      kind: 'solana_address',
      address: PAIR,
    });
  });

  test('jup_query_buy', () => {
    expect(
      classifyInput(`https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=${TRUMP}`),
    ).toEqual({ kind: 'solana_address', address: TRUMP });
  });

  test('solscan_tx', () => {
    expect(classifyInput(`https://solscan.io/tx/${SIG}`)).toEqual({ kind: 'tx_signature', signature: SIG });
    expect(classifyInput(SIG)).toEqual({ kind: 'tx_signature', signature: SIG });
  });

  test('coingecko_coin_link', () => {
    expect(classifyInput('https://www.coingecko.com/en/coins/official-trump')).toEqual({
      kind: 'coingecko_coin',
      coinId: 'official-trump',
    });
  });

  test('evm', () => {
    const a = '0xdac17f958d2ee523a2206206994597c13d831ec7';
    expect(classifyInput(a)).toEqual({ kind: 'evm_address', address: a });
  });

  test('tron', () => {
    const a = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
    expect(classifyInput(a)).toEqual({ kind: 'tron_address', address: a });
  });

  test('unknown_link', () => {
    expect(classifyInput('https://claim-sol-airdrop.xyz/x')).toEqual({
      kind: 'unknown_link',
      host: 'claim-sol-airdrop.xyz',
    });
  });

  test('empty', () => {
    expect(classifyInput('   ')).toEqual({ kind: 'empty' });
  });

  test('too_long', () => {
    expect(classifyInput('a'.repeat(201))).toEqual({ kind: 'too_long' });
    expect(classifyInput('a'.repeat(200)).kind).toBe('text');
  });

  test('invalid_chars', () => {
    expect(classifyInput('<script>alert(1)</script>')).toEqual({ kind: 'invalid_chars' });
    expect(classifyInput('trump\u0000')).toEqual({ kind: 'invalid_chars' });
  });

  test('question_is_text', () => {
    expect(classifyInput('is this token safe?')).toEqual({ kind: 'text', query: 'is this token safe?' });
  });
});

test('carry_keeps_searches_and_drops_link_queries', () => {
  const mint = '31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump';
  expect(carry(' trump ', mint)).toBe('trump');
  expect(carry(mint, mint)).toBe('');
  expect(carry(`https://pump.fun/coin/${mint}?ref=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM`, mint)).toBe('pump.fun/');
  expect(carry(`www.dexscreener.com/solana/${mint}`, mint)).toBe('dexscreener.com/');
});
