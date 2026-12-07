import { formatUsd } from '@/lib/format';
import type { Reason, ReasonCode, TokenFacts, Verdict } from '@/lib/types';

export const YOUNG_POOL_DAYS = 7;
export const CONCENTRATED_TOP10_PCT = 50;
export const HARD_TO_SELL_USD = 10_000;

type Severity = Reason['severity'];
const RANK: Record<Severity, number> = { warning: 0, caution: 1, info: 2 };
const LAUNCH_PHASE = 'Still in its launch phase, so it trades differently until it graduates';

/** Deterministic verdict from spec section 7. `now` and `poolCreatedAt` are epoch ms. */
export function evaluate(f: TokenFacts, now: number): Verdict {
  const listed = f.coinId !== null;
  const out: Reason[] = [];
  const add = (code: ReasonCode, severity: Severity, text: string, src: keyof TokenFacts['sources']) =>
    out.push({ code, severity, text, ...(f.sources[src] ? { source: f.sources[src] } : {}) });
  // One row of the table: unlisted / listed outcome; null means the row does not apply.
  const row = (code: ReasonCode, src: keyof TokenFacts['sources'], unlisted: [Severity, string] | null, whenListed: [Severity, string] | null) => {
    const hit = listed ? whenListed : unlisted;
    if (hit) add(code, hit[0], hit[1], src);
  };
  const t = f.token2022;
  const afterLaunch = f.launchComplete !== false;
  const poolAgeDays = f.poolCreatedAt === null ? null : (now - f.poolCreatedAt) / 86_400_000;

  if (f.isHoneypot === 'yes') row('honeypot', 'info', ['warning', 'Flagged as a token you may not be able to sell'], ['warning', 'Flagged as a token you may not be able to sell']);
  if (t?.nonTransferable) row('non_transferable', 'rpc', ['warning', "You can't sell or send this token"], ['warning', "You can't sell or send this token"]);
  if (t?.defaultFrozen) row('default_frozen', 'rpc', ['warning', 'New holders start with frozen tokens'], ['info', 'New holders start with frozen tokens until the issuer allows them']);
  if (t?.permanentDelegate) row('permanent_delegate', 'rpc', ['warning', 'The creator can take tokens from your wallet'], ['info', 'The issuer can move tokens, as regulated stablecoins do']);
  if (f.mintAuthority === 'yes') row('mint_authority', 'rpc', ['warning', 'The creator can still print more'], null);
  if (f.freezeAuthority === 'yes') row('freeze_authority', 'rpc', ['warning', 'Your tokens can be frozen'], ['info', 'The issuer can freeze tokens, which is common for regulated stablecoins']);
  if (t?.transferFeeBps) {
    const text = `Every transfer costs ${t.transferFeeBps / 100}%`;
    row('transfer_fee', 'rpc', ['caution', text], ['caution', text]);
  }
  if (t?.transferHook) row('transfer_hook', 'rpc', ['caution', 'Custom code runs on every transfer'], ['info', 'Custom code runs on every transfer']);
  if (f.sameNameAs) {
    const n = `${f.sameNameAs.name} (rank ${f.sameNameAs.rank})`;
    row('same_name', 'search', ['warning', `Same name as ${n}, but this is a different token`], ['info', `Shares a symbol with ${n}; this is a different listed token`]);
  }
  if (!f.hasMarketData) row('no_market', 'data', ['warning', 'Nothing trades this yet, so you may not be able to sell'], null);
  if (afterLaunch && f.top10Pct !== null && f.top10Pct > CONCENTRATED_TOP10_PCT) {
    const share = `${Math.round(f.top10Pct)}%`;
    if (poolAgeDays !== null && poolAgeDays < YOUNG_POOL_DAYS) row('young_concentrated', 'info', ['warning', `New, and 10 wallets hold ${share} of it`], null);
    row('listed_concentrated', 'info', null, ['info', `10 wallets hold ${share}. For listed tokens these are usually team, treasury or exchange wallets`]);
  }
  if (f.liquidityUsd !== null) {
    const pool = formatUsd(f.liquidityUsd);
    const hard = `Its pools hold ${pool}, so it may be hard to sell`;
    if (f.liquidityUsd < HARD_TO_SELL_USD) row('hard_to_sell', 'data', ['warning', hard], ['caution', hard]);
    else row('unverified_pool_size', 'data', ['caution', `Pool size (${pool}) is self-reported for unlisted tokens`], null);
  }
  if (!listed) add('not_listed', 'caution', 'Not listed on CoinGecko', 'search');
  if (f.launchComplete === false) add('launch_phase', 'caution', LAUNCH_PHASE, 'info');

  const ranked = out.filter((r) => r.severity !== 'info').sort((a, b) => RANK[a.severity] - RANK[b.severity]);
  return {
    level: ranked[0]?.severity === 'warning' ? 'warning' : ranked.length ? 'caution' : 'ok',
    reasons: ranked.slice(0, 3),
    notes: out.filter((r) => r.severity === 'info'),
  };
}
