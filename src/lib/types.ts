export type InputClass =
  | { kind: 'empty' }
  | { kind: 'too_long' }
  | { kind: 'invalid_chars' }
  | { kind: 'solana_address'; address: string }
  | { kind: 'tx_signature'; signature: string }
  | { kind: 'evm_address'; address: string }
  | { kind: 'btc_address'; address: string }
  | { kind: 'tron_address'; address: string }
  | { kind: 'coingecko_coin'; coinId: string }
  | { kind: 'unknown_link'; host: string }
  | { kind: 'text'; query: string };
