import { formatUsd } from '@/lib/format';
import type { Reason, ReasonCode, TokenFacts, Verdict } from '@/lib/types';

export const YOUNG_POOL_DAYS = 7;
export const CONCENTRATED_TOP10_PCT = 50;
export const HARD_TO_SELL_USD = 10_000;
// Listing excuses concentration and locks, so a thin pool is the one market risk left to flag.
export const LISTED_HARD_TO_SELL_USD = 50_000;
export const UNLOCKED_LIQUIDITY_PCT = 50;
// locked_liquidity_percentage updates daily, so a younger pool may still show its pre-lock value.
export const LOCK_CHECK_MIN_POOL_DAYS = 1;

type Severity = Reason['severity'];
const RANK: Record<Severity, number> = { warning: 0, caution: 1, info: 2 };
const LAUNCH_PHASE = 'Still on its launch site, such as pump.fun, where it trades differently until it moves to a regular pool';

/** Deterministic verdict from spec section 7. `now` and `poolCreatedAt` are epoch ms. */
export function evaluate(f: TokenFacts, now: number): Verdict {
  const listed = f.coinId !== null;
  const asListed = listed || !f.listingKnown;
  const out: Reason[] = [];
  const add = (code: ReasonCode, severity: Severity, text: string, src: keyof TokenFacts['sources']) =>
    out.push({ code, severity, text, ...(f.sources[src] ? { source: f.sources[src] } : {}) });
  // One row of the table: unlisted / listed outcome; null means the row does not apply.
  const row = (code: ReasonCode, src: keyof TokenFacts['sources'], unlisted: [Severity, string] | null, whenListed: [Severity, string] | null) => {
    const hit = asListed ? whenListed : unlisted;
    if (hit) add(code, hit[0], hit[1], src);
  };
  const t = f.token2022;
  const afterLaunch = f.launchComplete !== false;
  const poolAgeDays = f.poolCreatedAt === null ? null : (now - f.poolCreatedAt) / 86_400_000;

  if (f.isHoneypot === 'yes') row('honeypot', 'info', ['warning', 'Flagged as a token you may not be able to sell'], ['warning', 'Flagged as a token you may not be able to sell']);
  if (t?.nonTransferable) row('non_transferable', 'rpc', ['warning', "You can't sell or send this token"], ['warning', "You can't sell or send this token"]);
  if (t?.defaultFrozen) row('default_frozen', 'rpc', ['warning', 'New holders start with frozen tokens'], ['info', 'New holders start with frozen tokens until the issuer allows them']);
  if (t?.permanentDelegate) row('permanent_delegate', 'rpc', ['warning', 'The creator can take tokens from your wallet'], ['info', 'The issuer can move tokens, as regulated stablecoins do']);
  const authority = f.sources.rpc ? 'rpc' : 'info';
  if (f.mintAuthority === 'yes') row('mint_authority', authority, ['warning', 'The creator can still print more'], null);
  if (f.freezeAuthority === 'yes') row('freeze_authority', authority, ['warning', 'Your tokens can be frozen'], ['info', 'The issuer can freeze tokens']);
  if (t?.transferFeeBps) {
    const text = `Every transfer costs ${t.transferFeeBps / 100}%`;
    row('transfer_fee', 'rpc', ['caution', text], ['caution', text]);
  }
  if (t?.transferHook) row('transfer_hook', 'rpc', ['caution', 'Custom code runs on every transfer'], ['info', 'Custom code runs on every transfer']);
  if (f.sameNameAs) {
    const n = `${f.sameNameAs.name} (rank ${f.sameNameAs.rank})`;
    row('same_name', 'search', ['warning', `This is not the ${f.sameNameAs.name} listed on CoinGecko (rank ${f.sameNameAs.rank}). It only shares the ticker`], ['info', `Shares the ticker of ${n} on CoinGecko`]);
  }
  if (f.metadataMutable === 'yes') row('mutable_metadata', 'metadata', ['caution', "The creator can still change this token's name and logo"], null);
  if (f.market === 'missing') row('no_market', 'data', ['warning', 'No pool found on CoinGecko'], null);
  if (afterLaunch && f.top10Pct !== null && f.top10Pct > CONCENTRATED_TOP10_PCT) {
    const share = `${Math.round(f.top10Pct)}%`;
    const young = poolAgeDays !== null && poolAgeDays >= 0 && poolAgeDays < YOUNG_POOL_DAYS;
    if (young) row('young_concentrated', 'info', ['warning', `The main trading pool is new. The top 10 holders have ${share} of the token`], null);
    else row('concentrated', 'info', ['caution', `10 wallets hold ${share} of the token, so a few sellers can move the price`], null);
    row('listed_concentrated', 'info', null, ['info', `10 wallets hold ${share}. For listed tokens these are usually team, treasury or exchange wallets`]);
  }
  if (f.liquidityUsd !== null) {
    const pool = formatUsd(f.liquidityUsd);
    const hard = `The main trading pool holds ${pool}, so it may be hard to sell`;
    if (f.liquidityUsd < (asListed ? LISTED_HARD_TO_SELL_USD : HARD_TO_SELL_USD)) row('hard_to_sell', 'data', ['warning', hard], ['caution', hard]);
    else row('unverified_pool_size', 'data', ['caution', `Pool size (${pool}) is self-reported for unlisted tokens`], null);
  }
  const locked = f.lockedLiquidityPct;
  if (afterLaunch && locked !== null && poolAgeDays !== null && poolAgeDays >= LOCK_CHECK_MIN_POOL_DAYS && locked < UNLOCKED_LIQUIDITY_PCT) {
    const shown = Math.floor(locked); // never overstate the lock
    const text = locked === 0
      ? 'None of the money in the main pool is locked, so it can be pulled out at any time'
      : `${shown === 0 ? 'Less than 1%' : `Only ${shown}%`} of the money in the main pool is locked. The rest can be pulled out at any time`;
    row('unlocked_liquidity', 'pool', ['caution', text], null);
  }
  if (!listed && f.listingKnown) add('not_listed', 'caution', 'Not listed on CoinGecko', 'listing');
  if (f.launchComplete === false) add('launch_phase', 'caution', LAUNCH_PHASE, 'info');

  // A lookalike is the headline whenever it is a warning: it answers "is this the real one?".
  const lookalikeFirst = (r: Reason) => (r.code === 'same_name' ? 0 : 1);
  const ranked = out.filter((r) => r.severity !== 'info').sort((a, b) => RANK[a.severity] - RANK[b.severity] || lookalikeFirst(a) - lookalikeFirst(b));
  const top = ranked.slice(0, 3);
  // Whether CoinGecko lists it answers "is this the real one?", so it is never cut.
  const unlisted = ranked.find((r) => r.code === 'not_listed');
  if (unlisted && !top.includes(unlisted)) top.push(unlisted);
  return {
    level: ranked[0]?.severity === 'warning' ? 'warning' : ranked.length ? 'caution' : 'ok',
    reasons: top,
    notes: out.filter((r) => r.severity === 'info'),
  };
}
