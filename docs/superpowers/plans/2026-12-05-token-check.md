# Token Check Implementation Plan

> Product renamed **Second Look** on 2026-12-07 (repo `solana-second-look`). The same day the UI was redesigned on the Second Look Design System (https://claude.ai/artifact/D8xug9LB3Nx3BR5zLUxQtK, class prefix `sl-`), which replaces the Token Check Design System named in Task 11 and Global Constraints.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a web app where a crypto newcomer pastes anything they were sent (token address, ticker, link, wallet) and gets a plain-language, data-sourced answer: is it the listed token, what can its creator still do, and how did it do compared with holding Bitcoin.

**Architecture:** One Next.js App Router app on Vercel, deployed on day 1. Server code classifies input with pure functions, reads Solana accounts (including Token-2022 extensions) over RPC, and pulls CoinGecko data through an in-instance LRU cache with in-flight dedupe, serve-stale and a 429 circuit breaker; Vercel CDN (ISR) absorbs repeat traffic on token pages. Verdicts come from a pure deterministic rules engine. Upstash Redis holds only the rate limit, the unmatched-query log and helpful-votes.

**Tech Stack:** Next.js (latest, App Router, TypeScript, Tailwind from `create-next-app`), Vitest, `@solana/kit`, `@upstash/redis`, `@upstash/ratelimit`, `@vercel/analytics`, `next/og`. npm. Node 24.

**Spec:** `docs/superpowers/specs/2026-12-05-long-tail-token-check-design.md`

## Global Constraints

- All project files (code, comments, docs, UI copy) in English.
- $0 cost: Vercel Hobby, Upstash free, Helius free, CoinGecko Demo/Analyst key.
- Never commit API keys. `.env*` except `.env.example` is git-ignored. Keys are read only in server code.
- CoinGecko is the only source of market, holder and wallet data. Solana RPC is used to classify accounts and read mint data and Token-2022 extensions. No Jupiter, no RugCheck, no LLM.
- Every verdict comes from `evaluate()` (Task 6); every displayed number carries a `SourceRef`.
- Visual design and voice follow the Token Check Design System: https://claude.ai/artifact/PcPmzxonpWK8uroRdjm6d2 (read its README first).
- Copy rules: never "scam", "fake" or "rug" in verdicts; no "buy" call to action; no rocket emoji; gains and losses in the same neutral color and size; no jargon on the result card ("launch phase", not "bonding curve"; "may be incomplete", not "beta"); every "Listed on CoinGecko" label is followed by "Listed means CoinGecko tracks it — not that it is safe."; the BTC comparison sits below the risk section and ends with "Past moves don't predict future ones."
- Attribution: every page with CoinGecko data shows "Data provided by CoinGecko" linking to https://www.coingecko.com, per the attribution guide linked from the hackathon listing.
- Network is always `solana`. `COINGECKO_PLAN` = `demo` | `analyst`:
  - demo: base `https://api.coingecko.com/api/v3`, header `x-cg-demo-api-key`.
  - analyst: base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`.
- Analyst-only endpoints (wallet balances, wallet PnL) are never called when `COINGECKO_PLAN=demo`.
- Before writing Next.js code, read the matching page in `node_modules/next/dist/docs/` (route segment config, `generateStaticParams`, `redirect`, `notFound`, metadata, `error.tsx`, `opengraph-image`).
- Tests never hit live APIs; they use recorded fixtures in `tests/fixtures/`. Test only what can break: classifier, rules, resolver, what-if, cache, report, wallet.
- Every task ends with `git push`; Vercel's git integration deploys it to production.

## Review Focus

1. **Unlisted tokens reporting huge fake pool sizes** (live "bitcoin" search on 5 Dec returned unlisted "BTC" tokens reporting $0.6–1.6B) → never ordered above listed tokens, never "OK". Tests: Task 6 `unlisted_huge_reserve_is_not_ok`, Task 9 `listed_choices_rank_above_unlisted`.
2. **Solana address that also matches a Bitcoin regex** (`3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh`, Wormhole WBTC) → treated as Solana. Test: Task 2 `solana_address_starting_with_3`.
3. **Token account (ATA) pasted instead of the mint**, or a wallet/pool address opened at `/t/<address>` → redirected to the right page. Tests: Task 5 `token_account_resolves_to_mint`, Task 10 manual check.
4. **CoinGecko 429/5xx with an empty cache** → RPC facts + "Market data loading", never a 500 and never a verdict from incomplete data. Tests: Task 3 `throws_busy_when_no_stale`, Task 8 `report_degrades_to_rpc_only`.
5. **Links carrying referral or maker addresses** (`pump.fun/coin/<mint>?ref=<wallet>`, `dexscreener.com/solana/<pair>?maker=<wallet>`) → the path address, never the referrer. Test: Task 2 `link_ignores_referrer_in_query`.

---

## File Structure

```
src/
  lib/
    config.ts          env → Config
    types.ts           shared types
    input/classify.ts  pure input → InputClass
    cache.ts           getOrFetch: LRU + in-flight dedupe + serve-stale; circuit breaker
    redis.ts           optional Upstash client (null when not configured)
    coingecko.ts       cgGet + endpoint functions
    solana.ts          classifyAccount (incl. Token-2022 extensions)
    rules.ts           evaluate(facts) → Verdict (pure)
    whatif.ts          vsBtc, fx, niceAmount, currencyForLocale (pure)
    report.ts          buildTokenReport(mint)
    resolve.ts         resolveQuery(raw) → Resolution
    store.ts           logUnmatched, recordVote (Redis)
    wallet.ts          buildWalletReport(address)
  components/          Money, CurrencyPicker, SourceNote, Attribution, VerdictCard, HelpfulVote
  app/
    layout.tsx  page.tsx  error.tsx  not-found.tsx
    check/page.tsx
    t/[mint]/page.tsx  t/[mint]/opengraph-image.tsx
    w/[address]/page.tsx
    api/vote/route.ts
scripts/capture-fixtures.ts  scripts/export-log.ts
tests/fixtures/*.json  tests/*.test.ts
```

---

## Phase 1 — token check live

### Task 1: Scaffold and deploy on day 1

**Files:** project via `create-next-app`; `src/lib/config.ts`, `src/lib/redis.ts`, `vitest.config.ts`, `.env.example`; modify `.gitignore`, `src/app/layout.tsx`.

**Interfaces:**
- Produces: `getConfig(): Config`, `Config = { cgPlan: 'demo'|'analyst'; cgKey: string; cgBaseUrl: string; cgKeyHeader: string; rpcUrl: string }` (throws `Error('COINGECKO_API_KEY is not set')` / `Error('SOLANA_RPC_URL is not set')`). `getRedis(): Redis | null` reading `UPSTASH_REDIS_REST_URL`/`_TOKEN`, falling back to `KV_REST_API_URL`/`_TOKEN`.

- [ ] **Step 1:** Move `docs/` aside, run `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes`, restore `docs/`. `npm i @solana/kit @upstash/redis @upstash/ratelimit @vercel/analytics` and `npm i -D vitest tsx`.
- [ ] **Step 2:** `vitest.config.ts`: alias `@` → `src`, include `tests/**/*.test.ts`; `"test": "vitest run"`. `.gitignore` adds `.env*`, `!.env.example`, `data/`. `.env.example` lists `COINGECKO_API_KEY`, `COINGECKO_PLAN=demo`, `SOLANA_RPC_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
- [ ] **Step 3:** Implement `config.ts`, `redis.ts`. Add `<Analytics />` from `@vercel/analytics/next` to `layout.tsx`; title "Token Check".
- [ ] **Step 4:** `npm run build` → succeeds.
- [ ] **Step 5:** User actions: Helius free key; CoinGecko Demo key now (Analyst when it arrives); a public GitHub repo; Vercel login.
- [ ] **Step 6:** `git init`, commit `chore: scaffold`, push. `vercel link`, connect the git repo, add Upstash Redis (free) via Vercel Marketplace following the `vercel:marketplace` skill, `vercel env add` the other variables for Production and Preview, enable Web Analytics in the dashboard. Open the production URL → the default page loads.

### Task 2: Input classifier (pure)

**Files:** `src/lib/types.ts` (input types), `src/lib/input/classify.ts`, `tests/classify.test.ts`

**Interfaces:**
- Produces: `classifyInput(raw: string): InputClass`
  ```ts
  type InputClass =
    | { kind: 'empty' } | { kind: 'too_long' } | { kind: 'invalid_chars' }
    | { kind: 'solana_address'; address: string }
    | { kind: 'tx_signature'; signature: string }
    | { kind: 'evm_address'; address: string } | { kind: 'btc_address'; address: string } | { kind: 'tron_address'; address: string }
    | { kind: 'coingecko_coin'; coinId: string }
    | { kind: 'unknown_link'; host: string }
    | { kind: 'text'; query: string }
  ```
  Order: trim → `empty`; > 200 chars → `too_long`; control chars or `<>{}` → `invalid_chars`. URL (with or without scheme): allowlisted host (`pump.fun`, `dexscreener.com`, `birdeye.so`, `jup.ag`, `solscan.io`, `geckoterminal.com`, `coingecko.com`, with optional `www.`) → `coingecko.com/<lang>/coins/<id>` → `coingecko_coin`; `solscan.io/tx/<sig>` → `tx_signature`; else the first path segment that is a valid Solana address, else query keys `buy`, `outputMint`, `token`, `address` only; other hosts → `unknown_link`. Plain string: **valid Solana address first** (`isAddress` from `@solana/kit`) → `solana_address`; base58 of 86–88 chars → `tx_signature`; `^0x[0-9a-fA-F]{40}$` → evm; `^bc1[a-z0-9]{25,62}$` or `^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$` → btc; `^T[1-9A-HJ-NP-Za-km-z]{33}$` → tron; else `text` with a leading `$` removed.

- [ ] **Step 1: Write failing tests:**
  - `mint_address`: `6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN` → `solana_address`.
  - `solana_address_starting_with_3`: `3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh` → `solana_address`; `11111111111111111111111111111111` → `solana_address`.
  - `btc_legacy_and_bech32`: `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa` → `btc_address`; `bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh` → `btc_address`.
  - `ticker_strips_dollar`: `"  $TRUMP "` → `{kind:'text', query:'TRUMP'}`.
  - `link_ignores_referrer_in_query`: `https://pump.fun/coin/31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump?ref=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM` → the pump address; `dexscreener.com/solana/<pair>?maker=<wallet>` → `<pair>`.
  - `jup_query_buy`: `https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN` → the `buy` mint.
  - `solscan_tx`, `coingecko_coin_link` (`https://www.coingecko.com/en/coins/official-trump` → `official-trump`), `evm`, `tron` (`TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t`), `unknown_link` (`https://claim-sol-airdrop.xyz/x`), `empty`, `too_long`, `invalid_chars`, `question_is_text`.
- [ ] **Step 2:** `npm test -- classify` → FAIL. **Step 3:** implement. **Step 4:** → PASS.
- [ ] **Step 5:** Commit `feat: classify pasted input`, push.

### Task 3: Cache and circuit breaker

**Files:** `src/lib/cache.ts`, `tests/cache.test.ts`

**Interfaces:**
- Produces:
  - `getOrFetch<T>(key: string, ttlSec: number, fetcher: () => Promise<T>): Promise<Cached<T>>`, `Cached<T> = { value: T; fetchedAt: number; stale: boolean }`. In-memory LRU (`Map`, max 1000 entries), kept `ttlSec + 3600` s, fresh while age < `ttlSec`. Concurrent calls for one key share one fetcher promise. Fetcher throws and a stale entry exists → return it with `stale: true`; otherwise rethrow.
  - `class BusyError extends Error { constructor(public retryAfterSec: number) }`.
  - `circuit = { check(): void /* throws BusyError while open */; trip(seconds = 30): void }`.

- [ ] **Step 1: Write failing tests** (fake timers): `cache_hit_within_ttl`, `dedupes_inflight` (50 concurrent → 1 fetch), `stale_on_error`, `throws_busy_when_no_stale`, `circuit_open_then_closes` (`trip()` → `check()` throws with `retryAfterSec <= 30`; after 30 s it passes).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat: in-memory cache with dedupe, stale and circuit breaker`, push.

### Task 4: CoinGecko client + fixtures

**Files:** `src/lib/coingecko.ts`, `scripts/capture-fixtures.ts`, `tests/fixtures/*.json`, `tests/coingecko.test.ts`

**Interfaces:**
- Consumes: `getConfig`, `getOrFetch`, `circuit`, `BusyError`.
- Produces: `cgGet<T>(path: string, query: Record<string,string>, ttlSec: number): Promise<Cached<T | null>>` — calls `circuit.check()` first; 404 → `null` (cached 120 s); 429 → `circuit.trip()` and throw `BusyError(30)`; other non-2xx → `Error('coingecko <status> <path>')`. Cache key = path + sorted query, never the key. Endpoint functions:

  | Function | Path | TTL |
  |---|---|---|
  | `tokenInfo(mint)` | `/onchain/networks/solana/tokens/{mint}/info` | 900 |
  | `tokenData(mint)` | `/onchain/networks/solana/tokens/{mint}?include=top_pools` | 60 |
  | `poolOhlcvDay(pool, mint)` | `/onchain/networks/solana/pools/{pool}/ohlcv/day?limit=31&currency=usd&token={mint}` | 3600 |
  | `btcDailyUsd()` | `/coins/bitcoin/market_chart?vs_currency=usd&days=30&interval=daily` | 3600 |
  | `fxRates()` | `/simple/price?ids=bitcoin&vs_currencies={CURRENCIES}` | 300 |
  | `coinsList()` | `/coins/list?include_platform=true` | 86400 |
  | `searchCoins(q)` | `/search?query={q}` | 300 |
  | `searchPools(q)` | `/onchain/search/pools?query={q}&network=solana&include=base_token` | 300 |
  | `walletBalances(addr, page)` * | `/onchain/wallets/{addr}/balances?networks=solana&per_page={docs max}&page={page}` | 300 |
  | `walletPnl(addr)` * | `/onchain/wallets/{addr}/pnl?networks=solana` | 300 |

  `*` Analyst only: throw `Error('analyst_only')` without calling on demo. `CURRENCIES = usd,eur,gbp,jpy,inr,idr,vnd,php,ngn,brl,try,krw,aud,cad,sgd,myr,thb`. Read `per_page`'s documented maximum from https://docs.coingecko.com/reference/wallet-token-balances before coding.
  Normalize while parsing (types in `types.ts`): `mint_authority`/`freeze_authority` `'yes'|'no'|null` → `'yes'|'no'|'unknown'`; `is_honeypot` may be boolean or string → `'yes'|'no'|'unknown'`; numeric strings → `number | null`.

- [ ] **Step 1:** Write `scripts/capture-fixtures.ts` (`npx tsx scripts/capture-fixtures.ts`, reads `.env.local`). It saves raw CoinGecko responses for: `tokenInfo`+`tokenData` of OFFICIAL TRUMP `6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN`, USDC `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, WBTC (Wormhole) `3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh`, PYUSD `2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo`, and the first `…pump` token from `/onchain/networks/solana/new_pools`; `searchCoins`+`searchPools` for `trump` and `bitcoin`; `coinsList`; TRUMP's `poolOhlcvDay`; `btcDailyUsd`; `fxRates`. It also saves raw RPC `getAccountInfo` (jsonParsed) for those five mints, one wallet, one token account and one pool. About 25 CoinGecko calls. **The user runs it once**; commit the fixtures. If any address above turns out wrong (RPC says not a mint), the script prints it and the user picks the correct one.
- [ ] **Step 2: Write failing tests** (stub `fetch`): `sends_plan_header`, `404_is_null`, `429_trips_circuit` (next call rejects `BusyError` without fetching), `analyst_only_blocked_on_demo`, `normalizes_honeypot_boolean`.
- [ ] **Step 3–5:** FAIL → implement → PASS. Commit `feat: CoinGecko client and fixtures`, push.

### Task 5: Solana account classification + Token-2022 extensions

**Files:** `src/lib/solana.ts`, `tests/solana.test.ts`

**Interfaces:**
- Produces: `classifyAccount(address: string): Promise<AccountKind>` (cached 86400 s via `getOrFetch`):
  ```ts
  type Token2022 = { permanentDelegate: boolean; transferFeeBps: number | null; transferHook: boolean; defaultFrozen: boolean; nonTransferable: boolean }
  type AccountKind =
    | { kind: 'mint'; decimals: number; supply: string; mintAuthority: string | null; freezeAuthority: string | null; isNft: boolean; token2022: Token2022 | null }
    | { kind: 'token_account'; mint: string }
    | { kind: 'wallet' }
    | { kind: 'other'; owner: string }
  ```
  `await createSolanaRpc(rpcUrl).getAccountInfo(address(a), { encoding: 'jsonParsed' }).send()`. Token Program `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`, Token-2022 `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`; parsed `type` `mint` / `account`. Token-2022 extensions from `parsed.info.extensions[]` by `extension` name: `permanentDelegate`, `transferFeeConfig` (bps from `newerTransferFee.transferFeeBasisPoints`), `transferHook` (set when `programId` non-null), `defaultAccountState` (`accountState === 'frozen'`), `nonTransferable`. Confirm field names against the PYUSD RPC fixture before coding. `isNft = decimals === 0 && supply === '1'`. System Program owner or null account → wallet.

- [ ] **Step 1: Write failing tests** with the RPC fixtures: `usdc_mint` (freezeAuthority set, `token2022 === null`), `pyusd_extensions` (`permanentDelegate === true`, `transferHook` as in fixture), `token_account_resolves_to_mint`, `system_owner_is_wallet`, `missing_account_is_wallet`, `nft_detected`, `pool_is_other`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: Solana account classification with Token-2022 extensions`, push.

### Task 6: Rules engine (pure)

**Files:** `src/lib/rules.ts`, extend `types.ts`, `tests/rules.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type SourceRef = { label: string; path: string; fetchedAt: number }
  type Tri = 'yes' | 'no' | 'unknown'
  type TokenFacts = {
    address: string; name: string; symbol: string; coinId: string | null; gtVerified: boolean;
    mintAuthority: Tri; freezeAuthority: Tri; isHoneypot: Tri; token2022: Token2022 | null;
    top10Pct: number | null; liquidityUsd: number | null; priceUsd: number | null;
    poolCreatedAt: number | null; topPool: string | null; launchComplete: boolean | null;
    sameNameAs: { coinId: string; name: string; rank: number; mint: string | null } | null;
    hasMarketData: boolean;
    sources: { info?: SourceRef; data?: SourceRef; search?: SourceRef; rpc?: SourceRef };
  }
  type Reason = { code: ReasonCode; severity: 'warning' | 'caution' | 'info'; text: string; source?: SourceRef }
  type Verdict = { level: 'ok' | 'caution' | 'warning'; reasons: Reason[]; notes: Reason[] }
  function evaluate(f: TokenFacts, now: number): Verdict
  ```
  `ReasonCode` = one code per row of the spec section 7 table: `honeypot, non_transferable, default_frozen, permanent_delegate, mint_authority, freeze_authority, transfer_fee, transfer_hook, same_name, no_market, young_concentrated, listed_concentrated, hard_to_sell, unverified_pool_size, not_listed, launch_phase`. Severity and text per listed/unlisted exactly as in that table. Constants: `YOUNG_POOL_DAYS = 7`, `CONCENTRATED_TOP10_PCT = 50`, `HARD_TO_SELL_USD = 10_000`. Concentration rules apply only when `launchComplete !== false`. `'unknown'`/`null` never triggers. Reasons: warnings first, max 3; info → `notes`. Level = worst reason.

- [ ] **Step 1: Write failing tests** (facts built from fixtures by a `factsFrom(name)` test helper that mirrors Task 8 mapping, or literals):
  - `official_trump_not_warning`; `usdc_ok` (notes include `freeze_authority` info); `fresh_pump_warning`; `wbtc_listed_shared_symbol_not_warning` (`same_name` is info); `pyusd_not_warning` (permanent delegate and hook as info).
  - `unlisted_huge_reserve_is_not_ok` (unlisted, liquidity 1.6e9 → includes `unverified_pool_size`).
  - `unlisted_same_name_warns` (text contains the coin name).
  - `launch_phase_hides_concentration` (`launchComplete: false`, top10 95 → no `young_concentrated`, has `launch_phase`).
  - `unlisted_permanent_delegate_warns`, `unknown_never_triggers`, `max_three_reasons_warnings_first`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: deterministic rules incl. Token-2022`, push.

### Task 7: BTC comparison and currency (pure)

**Files:** `src/lib/whatif.ts`, `tests/whatif.test.ts`

**Interfaces:**
- Produces:
  - `vsBtc(tokenCandles: [number, number, ...number[]][], btcPrices: [number, number][], days: 1 | 7 | 30): VsBtc | null` — token candles `[unixSec, o, h, l, c, v]` from pool OHLCV (sort ascending first; the API may return newest first; use the close), BTC `[unixMs, usd]`. Start = earliest candle within `days`; BTC start = price closest to that time. `VsBtc = { actualDays: number; tokenPct: number; btcPct: number }`. `null` if fewer than 2 candles.
  - `fxFromBtc(prices: Record<string, number>): Record<string, number>` = `prices[cur] / prices.usd`.
  - `niceAmount(fxRate: number): number` — 100 USD in that currency rounded to 1 significant digit (`vnd` ≈ 2,600,000 → 3,000,000; `eur` 92 → 90; `usd` → 100).
  - `currencyForLocale(locale: string): string` for the 17 currencies, default `usd`.

- [ ] **Step 1: Write failing tests:** `token_down_btc_up` (closes 1.0 → 0.31, BTC 100 → 102 → `tokenPct ≈ -69`, `btcPct ≈ 2`); `unsorted_candles_sorted`; `young_pool_actual_days`; `single_candle_null`; `fx_from_btc`; `nice_amount_vnd_eur_usd`; `locale_map` (`vi-VN`→`vnd`, `en-GB`→`gbp`, `xx`→`usd`).
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: BTC comparison and currency helpers`, push.

### Task 8: Token report assembler

**Files:** `src/lib/report.ts`, `tests/report.test.ts`

**Interfaces:**
- Consumes: Task 4 functions, `classifyAccount`, `evaluate`, `vsBtc`, `fxFromBtc`.
- Produces: `buildTokenReport(mint: string): Promise<TokenReport>`,
  `TokenReport = { facts: TokenFacts; verdict: Verdict | null; vsBtc: Record<1|7|30, VsBtc | null> | null; fx: Record<string, number> | null; stale: boolean; partial: boolean }`.
  - `info`, `data`, `classifyAccount` in parallel. Authorities: Token Info values, falling back to RPC (non-null → `'yes'`, null → `'no'`) when Info is null or `'unknown'`. `token2022` from RPC. `launchComplete` from `launchpad_details.completed` (`null` when absent). `poolCreatedAt` = oldest `pool_created_at` among top pools.
  - `sameNameAs`: `searchCoins(symbol)` → coins with the same symbol (case-insensitive), different id, with `market_cap_rank`, best rank; kept only if better than the token's own rank (or the token is unlisted); its Solana mint from `coinsList()` `platforms.solana`.
  - BTC comparison and fx are best-effort (`BusyError` → `null`).
  - `info` and `data` both `BusyError` without stale data → facts from RPC only, `partial = true`, `verdict = null`.
  - `stale` = any piece stale.

- [ ] **Step 1: Write failing tests** (mock Task 4/5 with fixtures): `trump_report` (not warning, `sameNameAs === null`, `vsBtc[7]` not null); `maga_flagged` (coinId `maga`, symbol TRUMP → `sameNameAs.coinId === 'official-trump'`); `report_degrades_to_rpc_only` (`partial`, `verdict === null`, `mintAuthority === 'yes'` from RPC); `new_mint_no_coingecko_data` (info/data `null` → `warning` with `no_market`); `vsbtc_busy_is_null`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: token report with graceful degradation`, push.

### Task 9: Resolver, log and votes

**Files:** `src/lib/resolve.ts`, `src/lib/store.ts`, `scripts/export-log.ts`, `tests/resolve.test.ts`

**Interfaces:**
- Consumes: `classifyInput`, `classifyAccount`, `searchCoins`, `searchPools`, `coinsList`, `getRedis`.
- Produces:
  ```ts
  type Choice = { mint: string; name: string; symbol: string; listed: boolean; coinId: string | null; rank: number | null }
  type Resolution =
    | { type: 'token'; mint: string } | { type: 'wallet'; address: string }
    | { type: 'choices'; query: string; listed: Choice[]; unlisted: Choice[] }
    | { type: 'explain'; code: 'empty'|'too_long'|'invalid_chars'|'tx_signature'|'evm_address'|'btc_address'|'tron_address'
        |'unknown_link'|'nft'|'no_match'|'non_solana_coin'|'busy'; detail?: string; solanaVersions?: Choice[]; retryAfterSec?: number }
  function resolveQuery(raw: string): Promise<Resolution>
  function logUnmatched(normalized: string, kind: string): Promise<void>   // LPUSH tc:unmatched JSON + LTRIM 0 9999; no IP; Redis errors swallowed
  function recordVote(mint: string, helpful: boolean): Promise<void>        // HINCRBY tc:votes:<mint> yes|no 1
  ```
  - `solana_address` → `classifyAccount`: mint → token (NFT → explain `nft`); token_account → token(mint); wallet → wallet; other → `searchPools(address)` first pool's base token → token, else `no_match`.
  - `text` / `coingecko_coin`: listed = top 5 `searchCoins` coins (or the one id) whose `coinsList()` entry has `platforms.solana`, sorted by rank; unlisted = `searchPools` base tokens with `coingecko_coin_id === null`, deduped, max 10, always after listed, never sorted by reserve. Best-ranked coin (rank ≤ 100) without a Solana platform → explain `non_solana_coin`, `detail` = its name, `solanaVersions` = listed choices. One listed choice and no unlisted → token. Nothing → `no_match`.
  - `BusyError` → explain `busy`. Explains `no_match`, `unknown_link`, `invalid_chars` → `logUnmatched`.
  - `scripts/export-log.ts` (`npm run export-log`): writes `data/unmatched-<date>.json` and `data/votes-<date>.json`.

- [ ] **Step 1: Write failing tests:** `ticker_trump_choices` (listed[0] `official-trump`, `maga` after it); `listed_choices_rank_above_unlisted` (`bitcoin` → `non_solana_coin`, `detail === 'Bitcoin'`, `solanaVersions` has no unlisted "BTC" token and includes a listed wrapped BTC); `token_account_to_token`; `wallet_route`; `nft_explained`; `tx_explained`; `evm_explained`; `busy_explained`; `unmatched_logged`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: resolve any pasted input`, push.

### Task 10: Pages and flows

**Files:** `src/app/page.tsx`, `src/app/check/page.tsx`, `src/app/t/[mint]/page.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/api/vote/route.ts`, `src/components/{Money,CurrencyPicker,SourceNote,Attribution,VerdictCard,HelpfulVote}.tsx`

**Interfaces:**
- Consumes: `resolveQuery`, `buildTokenReport`, `classifyAccount`, `recordVote`, `niceAmount`, `currencyForLocale`.
- Behavior:
  - `/`: `<form action="/check" method="get">` with input `q` ("Paste a token address, ticker or link") and three example links ($TRUMP, a pump.fun link, the USDC address).
  - `/check?q=`: `@upstash/ratelimit` sliding window 20/min per IP (first `x-forwarded-for` entry), skipped without Redis (`shortcut: no per-IP limit without Redis`). token → `redirect('/t/<mint>')`; wallet → `redirect('/w/<address>')`; choices → listed list + collapsed `<details>` for unlisted; explain → one plain sentence per code plus "Try pasting…" examples; `busy` → "Busy — try again in N seconds."
  - `/t/[mint]`: `export const revalidate = 60` and `generateStaticParams() { return [] }` (confirm against the Next docs this enables ISR). Invalid address → `notFound()`; `classifyAccount` not a mint → `redirect` to `/t/<mint>` (token account) or `/w/<address>` (wallet) or `/check?q=<address>` (other). Renders `VerdictCard` sections in this order: level (text label + icon, not color only) and up to 3 reasons → "What the creator can still do" → "Can you sell it easily" → "Who holds most of it" (hidden in launch phase) → age → "Good to know" notes → "Compared with holding Bitcoin" (1/7/30 toggle, percent plus `niceAmount` line, both in neutral color, "Returns measured in USD. Past moves don't predict future ones.") → `HelpfulVote` → "Copy link". `stale` → "Data as of X min ago"; `partial` → RPC facts + "Market data loading — retry in N s".
  - `Money`/`CurrencyPicker` (client): render USD on the server and first client render, switch to the stored or locale currency in `useEffect` (no hydration mismatch); `localStorage['tc:currency']`.
  - `HelpfulVote` (client): POST `/api/vote` `{ mint, helpful }` → `recordVote`; validate `mint` with `isAddress`, rate-limit like `/check`; shows "Thanks".
  - `error.tsx`: "Something went wrong — try again", a retry button and the search box. `not-found.tsx`: the search box and examples.
- [ ] **Step 1:** Read the Next docs listed in Global Constraints.
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** `npm run build` → `/t/[mint]` reported as ISR / revalidate 60.
- [ ] **Step 4:** `npm run dev` with a Demo key; check: `/check?q=%24TRUMP` (Official Trump first, listed caveat shown); `/check?q=6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN` → `/t/…` not Warning, attribution visible; `/t/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` OK; `/t/<a wallet address>` → redirected to `/w/…`; `/check?q=bitcoin` → explanation with Solana versions; `/check?q=0xdac17f958d2ee523a2206206994597c13d831ec7` → Ethereum explanation; `/check?q=` → empty message; a vote click returns "Thanks".
- [ ] **Step 5:** Commit `feat: home, resolver, token page, error pages, votes`, push; repeat Step 4 on production and confirm a second request to the same `/t/<mint>` has `x-vercel-cache: HIT` or `STALE`.

### Task 11: Design, copy and mobile pass

**Files:** components and pages from Task 10.

- [ ] **Step 1:** Apply the Token Check Design System (https://claude.ai/artifact/PcPmzxonpWK8uroRdjm6d2): copy its `tokens.json` values into CSS variables in `src/app/globals.css`, port `components/bundle.css` (class prefix `tc-`) and build each component from its preview and README; load Geist and Geist Mono with `next/font`. Match the three reference screens (Home, Token result desktop, Token result phone).
- [ ] **Step 2:** Copy pass against Global Constraints: no jargon, no banned words, listed caveat everywhere "Listed" appears, every number has a `SourceNote`.
- [ ] **Step 3:** Check on a real phone (or Chrome device mode at 360×800): home, choices, TRUMP, USDC, a fresh pump token, a partial/busy state, error page.
- [ ] **Step 4:** Commit `feat: design and mobile pass`, push. **Phase 1 is done: share the URL and start the real-user test.**

---

## Phase 2 — wallet scan, share image, load check

### Task 12: Wallet scan with spam flags (needs the Analyst key)

**Files:** `src/lib/wallet.ts`, `src/app/w/[address]/page.tsx`, `tests/wallet.test.ts`

**Interfaces:**
- Consumes: `walletBalances`, `walletPnl`, `evaluate`.
- Produces: `buildWalletReport(address: string): Promise<WalletReport | { unavailable: true }>` (`unavailable` on demo):
  `WalletReport = { totalValueUsd: number; holdings: Holding[]; pnlSupported: boolean; stale: boolean }`, `Holding = { mint: string; name: string; symbol: string; valueUsd: number | null; listed: boolean; spam: boolean; verdict: Verdict; realizedPnlUsd: number | null; unrealizedPnlUsd: number | null }`.
  - Up to 2 pages of balances; facts per holding from balance fields only (`coingecko_coin_id`, `total_reserve_in_usd`, price); everything else `unknown`.
  - `spam = !listed && (valueUsd === null || valueUsd === 0 || /https?:|www\.|\.(com|io|xyz|net|org)\b|claim|visit|airdrop|reward/i.test(name + ' ' + symbol))`.
  - Holdings ordered: spam last in a collapsed "Unsolicited tokens" section with the text "Looks like unsolicited spam — don't visit links in its name and don't try to sell it."; others by value.
  - PnL: call `walletPnl` once; on error or no Solana entries → `pnlSupported = false` and the column is hidden.
- Page: `metadata.robots = { index: false }`, no OG image; `unavailable` → "Wallet scan is temporarily unavailable."; empty → "No tokens found in this wallet."
- [ ] **Step 1: Write failing tests:** `demo_unavailable`, `spam_flagged_by_name` (name "Visit claim-sol.xyz"), `zero_value_unlisted_is_spam`, `listed_zero_value_not_spam`, `pnl_unsupported_hidden`, `empty_wallet`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** When the Analyst key arrives: set `COINGECKO_API_KEY` and `COINGECKO_PLAN=analyst` in Vercel, redeploy, **call wallet PnL for a known active Solana wallet first** and record whether Solana is supported; then check the wallet page in production.
- [ ] **Step 6:** Commit `feat: wallet scan with spam flags`, push.

### Task 13: Share image

**Files:** `src/app/t/[mint]/opengraph-image.tsx`

- [ ] **Step 1:** Read the `opengraph-image` doc in `node_modules/next/dist/docs/`.
- [ ] **Step 2:** 1200×630 `ImageResponse`: name + symbol, level label, first reason, "7 days: token {tokenPct}% · Bitcoin {btcPct}%" in one neutral color (omitted when null), "Data provided by CoinGecko". Uses `buildTokenReport` (cached).
- [ ] **Step 3:** Build, open `/t/<TRUMP>/opengraph-image` locally, deploy, paste the production URL into an X or Telegram draft to confirm the preview.
- [ ] **Step 4:** Commit `feat: share image`, push.

### Task 14: Light load check

- [ ] **Step 1:** `npx autocannon -c 50 -d 30 "https://<prod>/check?q=trump"` and `npx autocannon -c 50 -d 30 "https://<prod>/check?q=6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN"`.
- [ ] **Step 2:** Record p50/p99, non-2xx count and CoinGecko calls used (dashboard before/after) in `docs/load-test.md`. Pass bar: no 5xx; busy pages instead of errors if the quota is hit.
- [ ] **Step 3:** Commit `docs: load check`, push.

---

## Phase 3 — feedback and submission

### Task 15: Feedback fixes, README, demo, submit

- [ ] **Step 1:** `npm run export-log`; read unmatched queries and votes; fix the top patterns (each fix starts with a failing classifier/resolver test). No new features.
- [ ] **Step 2:** README: the problem in one paragraph; live URL; setup (`npm i`, `.env.example`, `npm run dev`, `npm test`); "How CoinGecko API is used" (Task 4 table); "How Solana is used" (account classification, token account → mint, mint/freeze authority, Token-2022 extensions); the five rule test cases with actual results; real-user evidence (page views from Vercel Analytics, votes, unmatched-query count); load check summary; 2–4 screenshots; "Built from 1 Dec 2026".
- [ ] **Step 3:** Demo script (≤ 3 min): a lookalike $TRUMP pasted from Telegram → choices and Warning on the lookalike; a pump.fun link with `?ref=` → correct token, launch phase; a wallet with airdropped spam → spam section. Close on real-user numbers.
- [ ] **Step 4:** Pre-submit checks: `npm test` and `npm run build` pass; `git log -p | grep -iE "CG-[A-Za-z0-9]{10,}|api-key: *[A-Za-z0-9]{10,}"` prints nothing; repo public; live URL works in a private window and on a phone.
- [ ] **Step 5:** User records the video and submits on Superteam Earn before 15 Dec. Commit `docs: README for submission`, push.
