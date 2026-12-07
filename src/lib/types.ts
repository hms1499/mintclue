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

export type Token2022 = {
  permanentDelegate: boolean;
  transferFeeBps: number | null;
  transferHook: boolean;
  defaultFrozen: boolean;
  nonTransferable: boolean;
};

export type SourceRef = { label: string; path: string; fetchedAt: number };
export type Tri = 'yes' | 'no' | 'unknown';

export type TokenFacts = {
  address: string;
  name: string;
  symbol: string;
  coinId: string | null;
  gtVerified: boolean;
  mintAuthority: Tri;
  freezeAuthority: Tri;
  isHoneypot: Tri;
  token2022: Token2022 | null;
  top10Pct: number | null;
  liquidityUsd: number | null;
  priceUsd: number | null;
  /** epoch milliseconds */
  poolCreatedAt: number | null;
  topPool: string | null;
  launchComplete: boolean | null;
  sameNameAs: { coinId: string; name: string; rank: number; mint: string | null } | null;
  hasMarketData: boolean;
  sources: { info?: SourceRef; data?: SourceRef; search?: SourceRef; rpc?: SourceRef };
};

export type ReasonCode =
  | 'honeypot' | 'non_transferable' | 'default_frozen' | 'permanent_delegate' | 'mint_authority'
  | 'freeze_authority' | 'transfer_fee' | 'transfer_hook' | 'same_name' | 'no_market'
  | 'young_concentrated' | 'listed_concentrated' | 'hard_to_sell' | 'unverified_pool_size'
  | 'not_listed' | 'launch_phase';

export type Reason = { code: ReasonCode; severity: 'warning' | 'caution' | 'info'; text: string; source?: SourceRef };
export type Verdict = { level: 'ok' | 'caution' | 'warning'; reasons: Reason[]; notes: Reason[] };
