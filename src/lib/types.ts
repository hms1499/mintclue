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
  /** From the tokenMetadata extension: null when the mint has none. */
  metadataUpdatable: boolean | null;
};

export type SourceRef = { label: string; path: string; fetchedAt: number; stale: boolean };
export type Tri = 'yes' | 'no' | 'unknown';
export type CheckStatus = 'checked' | 'missing' | 'unavailable';

export type TokenFacts = {
  address: string;
  name: string;
  symbol: string;
  coinId: string | null;
  listingKnown: boolean;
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
  launchComplete: boolean | null;
  sameNameAs: { coinId: string; name: string; rank: number; mint: string | null } | null;
  market: CheckStatus;
  /** Share of the reference pool's liquidity that is locked or burned, 0–100; null when not reported. */
  lockedLiquidityPct: number | null;
  /** Whether the token's name and logo can still be changed. */
  metadataMutable: Tri;
  sources: { info?: SourceRef; data?: SourceRef; listing?: SourceRef; search?: SourceRef; rpc?: SourceRef; pool?: SourceRef; metadata?: SourceRef };
};

export type ReasonCode =
  | 'honeypot' | 'non_transferable' | 'default_frozen' | 'permanent_delegate' | 'mint_authority'
  | 'freeze_authority' | 'transfer_fee' | 'transfer_hook' | 'same_name' | 'no_market'
  | 'young_concentrated' | 'concentrated' | 'listed_concentrated' | 'hard_to_sell' | 'unverified_pool_size'
  | 'not_listed' | 'launch_phase' | 'unlocked_liquidity' | 'mutable_metadata';

export type Reason = { code: ReasonCode; severity: 'warning' | 'caution' | 'info'; text: string; source?: SourceRef };
export type Verdict = { level: 'ok' | 'caution' | 'warning'; reasons: Reason[]; notes: Reason[] };

export type Distribution = { top10: number; next10: number | null; next20: number | null; rest: number | null };

/** What the result page shows about who the token is, beyond the facts the rules use. */
export type TokenProfile = {
  imageUrl: string | null;
  description: string | null;
  website: string | null;
  twitter: string | null;
  holdersCount: number | null;
  distribution: Distribution | null;
  priceChange24h: number | null;
};

/** Normalized `/onchain/networks/solana/tokens/{mint}/info`. */
export type TokenInfo = {
  name: string;
  symbol: string;
  coinId: string | null;
  gtVerified: boolean;
  mintAuthority: Tri;
  freezeAuthority: Tri;
  isHoneypot: Tri;
  top10Pct: number | null;
  launchComplete: boolean | null;
  imageUrl: string | null;
  description: string | null;
  website: string | null;
  twitter: string | null;
  holdersCount: number | null;
  distribution: Distribution | null;
};

export type PoolSummary = {
  address: string;
  name: string;
  createdAt: number | null;
  reserveUsd: number | null;
  priceChange24h: number | null;
  volumeUsd24h: number | null;
  sells24h: number | null;
  lastTradeAt: number | null;
};

/** Normalized `/onchain/networks/solana/tokens/{mint}?include=top_pools`. */
export type TokenData = {
  name: string;
  symbol: string;
  coinId: string | null;
  priceUsd: number | null;
  launchComplete: boolean | null;
  pool: PoolSummary | null;
  market: CheckStatus;
};

export type SearchCoin = { id: string; name: string; symbol: string; market_cap_rank: number | null; thumb?: string };
export type CoinListEntry = { id: string; symbol: string; name: string; platforms: Record<string, string | null> };
export type PoolSearchHit = { pool: string; base: { address: string; name: string; symbol: string; coinId: string | null; imageUrl: string | null } | null };

export type AccountKind =
  | { kind: 'mint'; decimals: number; supply: string; mintAuthority: string | null; freezeAuthority: string | null; isNft: boolean; token2022: Token2022 | null }
  | { kind: 'token_account'; mint: string }
  | { kind: 'wallet' }
  | { kind: 'other'; owner: string };

/** `imageUrl` is set for listed choices only: an unlisted copy's borrowed logo would make it look legitimate. */
export type Choice = { mint: string; name: string; symbol: string; listed: boolean; coinId: string | null; rank: number | null; imageUrl?: string | null };

export type ExplainCode =
  | 'empty' | 'too_long' | 'invalid_chars' | 'tx_signature' | 'evm_address' | 'btc_address' | 'tron_address'
  | 'unknown_link' | 'nft' | 'no_match' | 'non_solana_coin' | 'busy';

export type Resolution =
  | { type: 'token'; mint: string }
  | { type: 'wallet'; address: string }
  | { type: 'choices'; query: string; listed: Choice[]; unlisted: Choice[] }
  | { type: 'explain'; code: ExplainCode; detail?: string; solanaVersions?: Choice[]; unlisted?: Choice[]; retryAfterSec?: number };

/** One pool from a CoinGecko pool list, keyed by its base token. */
export type PoolRow = {
  address: string;
  name: string;
  symbol: string;
  listed: boolean;
  reserveUsd: number | null;
  change24h: number | null;
  createdAt: number | null;
  /** Listed tokens only: an unlisted copy's borrowed logo would make it look legitimate. */
  imageUrl: string | null;
};
