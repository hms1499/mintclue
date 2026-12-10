# Pool Lock and Name-Change Control Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two new caution rules for unlisted tokens: "the money in the main pool isn't locked" and "the creator can still change the name and logo". Each shows its number and its source.

**Architecture:**
- Pure rule logic lives in `src/lib/rules.ts`. It only reads two new `TokenFacts` fields.
- Data comes from one new CoinGecko call, `poolLock` (`/pools/{address}`), and one new Solana RPC read, `readMetadataMutable` (the Metaplex metadata PDA). There is also a zero-cost read of the Token-2022 `tokenMetadata` extension, inside the existing `readAccount`.
- `buildTokenReport` fires both new calls in its second `Promise.all`, wrapped in `maybe()`. The result page adds one `Locked in pool` stat.

**Tech Stack:** Next.js App Router, TypeScript, `@solana/kit` (`getProgramDerivedAddress`, `getAddressEncoder`, `getUtf8Encoder`), Vitest with fixture-backed fetch.

**Spec:** `docs/superpowers/specs/2026-12-10-pool-lock-and-metadata-control.md`

## Global Constraints

- Before **every** commit, run `npm run lint && npm test && npm run build`. Lint must report 0 errors; the 93 existing warnings are not yours. Stop `next dev` before you run `build`.
- Commit messages follow Conventional Commits with a lowercase summary and no scope. End each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Commit straight to `main` and never push.
- Never write "scam", "fake" or "safe". Every number shows its source. Neither rule fires for listed tokens, nor when `listingKnown` is false.
- Both rules have severity `caution`, never `warning`.
- Copy is fixed by the spec. Use it verbatim:
  - `None of the money in the main pool is locked, so it can be pulled out at any time`
  - `Only ${pct}% of the money in the main pool is locked. The rest can be pulled out at any time`
  - `The creator can still change this token's name and logo`
  - `Pool lock status unavailable`
  - `Name-change check unavailable`
  - `Locked in pool`
  - `Not reported for this pool type`
  - `Checked daily, not yet for this pool`
  - `Locked money can't be pulled from the pool. It doesn't stop holders from selling.`
- The percentage is always `Math.floor` of the value, in rules and UI alike, so the lock is never overstated: 99.997 shows as 99.
- Tests live in `tests/<module>.test.ts` and never hit live APIs.
- Deviation from the spec: we do **not** add capture-script entries, and we don't re-record fixtures (that needs the user's ask). Parser tests build Metaplex bytes in the test file. The pool route serves a small hand-written fixture.

## Review Focus

1. **An unlisted token with four cautions** (mutable, unlocked, unverified pool size, not listed). `reasons` keeps the top three, so `not_listed` drops out. Expected: the page still states the listing status elsewhere (the summary or listing source). Check this in the Task 5 smoke test. Task 1 pins the order.
2. **A pool younger than 1 day reporting 0%.** The value may be from before the creator locked it. Expected: no reason, and the stat reads `Checked daily, not yet for this pool`. Pinned in Task 1 and Task 5.
3. **A Metaplex account that is shorter than its declared strings,** whether corrupt or a different account version. Expected: `unknown`, no throw, no caution. Pinned in Task 3.
4. **A CoinGecko pool value outside 0–100, or a non-numeric string.** Expected: clamped, or `null`. Pinned in Task 2.
5. **The `/pools/{address}` request failing on a listed token.** Expected: no coverage note (the rule can't apply to listed tokens), and the stat shows `—`. Pinned in Task 4.

---

### Task 1: Facts fields and both rules

**Files:**
- Modify: `src/lib/types.ts` (`TokenFacts`, `ReasonCode`)
- Modify: `src/lib/rules.ts`
- Modify: `src/lib/report.ts` (facts literal only: placeholders)
- Test: `tests/rules.test.ts`

**Interfaces:**
- Produces, in `TokenFacts`:
  - `lockedLiquidityPct: number | null`
  - `metadataMutable: Tri`
  - `sources.pool?: SourceRef`
  - `sources.metadata?: SourceRef`
- Produces `ReasonCode` members `'unlocked_liquidity' | 'mutable_metadata'`.
- Produces, exported from `rules.ts`:
  - `UNLOCKED_LIQUIDITY_PCT = 50`
  - `LOCK_CHECK_MIN_POOL_DAYS = 1`

- [ ] **Step 1: Write the failing tests** in `tests/rules.test.ts`. Add `lockedLiquidityPct: null, metadataMutable: 'unknown'` to `base`, and a new `describe('evaluate: pool lock and name-change control')`:

```ts
const UNLISTED_OLD_POOL = facts({}); // base is unlisted, pool 100 days old, liquidity 50k
const reasonOf = (f: TokenFacts, code: string) => evaluate(f, NOW).reasons.find((r) => r.code === code);
const anywhere = (f: TokenFacts, code: string) => { const v = evaluate(f, NOW); return codes([...v.reasons, ...v.notes]).includes(code); };

test('unlocked_none', () => expect(reasonOf(facts({ lockedLiquidityPct: 0.0009 }), 'unlocked_liquidity')).toMatchObject({ severity: 'caution', text: 'None of the money in the main pool is locked, so it can be pulled out at any time' }));
test('unlocked_partial_floors', () => expect(reasonOf(facts({ lockedLiquidityPct: 49.9 }), 'unlocked_liquidity')?.text).toBe('Only 49% of the money in the main pool is locked. The rest can be pulled out at any time'));
test('locked_at_threshold_or_above_is_silent', () => { for (const p of [50, 99.997, 100]) expect(anywhere(facts({ lockedLiquidityPct: p }), 'unlocked_liquidity')).toBe(false); });
test('not_reported_is_silent', () => expect(anywhere(facts({ lockedLiquidityPct: null }), 'unlocked_liquidity')).toBe(false));
test('pool_under_a_day_is_silent', () => expect(anywhere(facts({ lockedLiquidityPct: 0, poolCreatedAt: NOW - 12 * 3_600_000 }), 'unlocked_liquidity')).toBe(false));
test('pool_age_unknown_is_silent', () => expect(anywhere(facts({ lockedLiquidityPct: 0, poolCreatedAt: null }), 'unlocked_liquidity')).toBe(false));
test('listed_unlocked_is_silent', () => expect(anywhere(facts({ coinId: 'x', lockedLiquidityPct: 0 }), 'unlocked_liquidity')).toBe(false));
test('listing_unknown_unlocked_is_silent', () => expect(anywhere(facts({ listingKnown: false, lockedLiquidityPct: 0 }), 'unlocked_liquidity')).toBe(false));
test('launch_phase_unlocked_is_silent', () => expect(anywhere(facts({ launchComplete: false, lockedLiquidityPct: 0 }), 'unlocked_liquidity')).toBe(false));

test('mutable_unlisted_is_caution', () => expect(reasonOf(facts({ metadataMutable: 'yes' }), 'mutable_metadata')).toMatchObject({ severity: 'caution', text: "The creator can still change this token's name and logo" }));
test('mutable_no_or_unknown_is_silent', () => { for (const m of ['no', 'unknown'] as const) expect(anywhere(facts({ metadataMutable: m }), 'mutable_metadata')).toBe(false); });
test('mutable_listed_is_silent', () => expect(anywhere(facts({ coinId: 'x', metadataMutable: 'yes' }), 'mutable_metadata')).toBe(false));
test('lookalike_stays_headline', () => {
  const v = evaluate(facts({ metadataMutable: 'yes', sameNameAs: { coinId: 'bitcoin', name: 'Bitcoin', rank: 1, mint: null } }), NOW);
  expect(v.reasons[0].code).toBe('same_name');
});
test('four_cautions_keep_top_three_in_rule_order', () => {
  const v = evaluate(facts({ metadataMutable: 'yes', lockedLiquidityPct: 0 }), NOW);
  expect(codes(v.reasons)).toEqual(['mutable_metadata', 'unverified_pool_size', 'unlocked_liquidity']);
});
```

- [ ] **Step 2: Run** `npx vitest run tests/rules.test.ts`. Expected: the new tests FAIL (no such codes), and the existing tests still pass.

- [ ] **Step 3: Implement.**
  - **types.ts:** add the fields and codes listed under Interfaces.
  - **rules.ts:** add the two constants next to `CONCENTRATED_TOP10_PCT`.
    - Push `mutable_metadata` (source key `metadata`) **right after the `same_name` block**. Use `row(code, src, ['caution', text], null)`.
    - Push `unlocked_liquidity` (source key `pool`) **right after the liquidity block**. Its condition is `afterLaunch && f.lockedLiquidityPct !== null && poolAgeDays !== null && poolAgeDays >= LOCK_CHECK_MIN_POOL_DAYS && f.lockedLiquidityPct < UNLOCKED_LIQUIDITY_PCT`. Pick the text from `Math.floor(pct) === 0`.
  - **report.ts:** add `lockedLiquidityPct: null, metadataMutable: 'unknown'` to the facts literal, so the build typechecks. Task 4 fills them in.

- [ ] **Step 4: Run** `npx vitest run tests/rules.test.ts`. Expected: all PASS.

- [ ] **Step 5: Commit.** Run `npm run lint && npm test && npm run build`, then commit `src/lib/types.ts src/lib/rules.ts src/lib/report.ts tests/rules.test.ts` with the message `feat: caution rules for unlocked pool money and changeable token names`.

---

### Task 2: `poolLock` CoinGecko call

**Files:**
- Modify: `src/lib/coingecko.ts`
- Create: `tests/fixtures/cg-pool-trump.json`
- Modify: `tests/helpers/fixtures.ts` (route)
- Test: `tests/coingecko.test.ts`

**Interfaces:**
- Produces `export function poolLock(address: string): Promise<Cached<number | null>>`. It calls `cgGet` on `` `${NET}/pools/${address}` `` with no query and a TTL of `21_600` (6 h). The value is `num(data.attributes.locked_liquidity_percentage)` clamped to `[0, 100]`; it is `null` when the field is missing or non-numeric and on a 404.
- Produces the fixture route `^/onchain/networks/solana/pools/[^/]+$` → `cg-pool-trump`. Put it **after** the existing `ohlcv` route.

- [ ] **Step 1: Create the fixture** `tests/fixtures/cg-pool-trump.json`. It is hand-trimmed from the live response of 2026-12-10, where Meteora DLMM reports `null`:

```json
{ "data": { "id": "solana_3C5YE97HADPDxZehYq9Cis8AXr9aNyrUsczKzE1nDbW9", "type": "pool", "attributes": { "address": "3C5YE97HADPDxZehYq9Cis8AXr9aNyrUsczKzE1nDbW9", "name": "TRUMP / USDC", "locked_liquidity_percentage": null } } }
```

- [ ] **Step 2: Write the failing tests** in `tests/coingecko.test.ts`, following that file's `load()` and fetch-stub pattern:
  - `pool_lock_reads_percentage`: the body has `"99.997"`, and the call resolves to `99.997`. The request path ends with `/onchain/networks/solana/pools/P1`.
  - `pool_lock_null_when_not_reported`: the field is `null`, and the call resolves to `null`.
  - `pool_lock_null_on_404`: the call resolves to `null`.
  - `pool_lock_clamps_and_rejects_junk`: `"150"` gives `100`, `"-3"` gives `0`, and `"abc"` gives `null`. Use a different pool address per case, since the cache key includes the path.

- [ ] **Step 3: Run** `npx vitest run tests/coingecko.test.ts`. Expected: FAIL with "poolLock is not a function".

- [ ] **Step 4: Implement** `poolLock` with the existing `cgGet` and `map` helpers. Add the fixture route in `tests/helpers/fixtures.ts`.

- [ ] **Step 5: Run** `npx vitest run tests/coingecko.test.ts`. Expected: PASS.

- [ ] **Step 6: Commit.** Run the three checks, then commit with the message `feat: read locked pool liquidity from coingecko`.

---

### Task 3: Name-change control readers

**Files:**
- Modify: `src/lib/types.ts` (`Token2022`)
- Modify: `src/lib/solana.ts`
- Test: `tests/solana.test.ts`, `tests/rules.test.ts` (the `t22` literal only)

**Interfaces:**
- Produces `Token2022.metadataUpdatable: boolean | null`:
  - `true` when `extensions[tokenMetadata].state.updateAuthority` is a non-null string
  - `false` when it is `null`
  - `null` when the extension is absent
- Produces `export function metaplexIsMutable(data: Uint8Array): Tri`.
- Produces `export function readMetadataMutable(mint: string): Promise<Cached<Tri>>`:
  - It derives the PDA with `getProgramDerivedAddress({ programAddress: METAPLEX, seeds: [getUtf8Encoder().encode('metadata'), getAddressEncoder().encode(METAPLEX), getAddressEncoder().encode(address(mint))] })`, where `METAPLEX = 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s'`.
  - It calls `getAccountInfo(pda, { encoding: 'base64' })` through `getOrFetch` under the key `` `rpc:meta:${mint}` `` with a TTL of `86400`.
  - When no account exists, it returns `'unknown'`.
  - RPC errors propagate, so `maybe()` in the report sees the failure.

- [ ] **Step 1: Write the failing tests** in `tests/solana.test.ts`:
  - Update `pyusd_extensions` so its `toEqual` includes `metadataUpdatable: true`. The fixture's authority is `2apBGMsS…YqJjk`.
  - In `pump_token2022_without_risky_extensions`, add `metadataUpdatable: false` to its `toMatchObject`.
  - Add a test helper that builds Metaplex bytes. The layout comes from the spec, and the key byte is 4:

    ```ts
    function metaplexBytes({ isMutable, creators }: { isMutable: boolean; creators: number }) {
      const str = (s: string) => [...new Uint8Array(new Uint32Array([s.length]).buffer), ...new TextEncoder().encode(s)];
      return Uint8Array.from([4, ...new Array(64).fill(1), ...str('Name'), ...str('SYM'), ...str('https://x'), 0, 0,
        ...(creators ? [1, creators, 0, 0, 0, ...new Array(34 * creators).fill(2)] : [0]), 0, isMutable ? 1 : 0]);
    }
    ```

  - `metaplex_mutable_without_creators`: `metaplexIsMutable(metaplexBytes({ isMutable: true, creators: 0 }))` returns `'yes'`.
  - `metaplex_immutable_with_creators`: `metaplexIsMutable(metaplexBytes({ isMutable: false, creators: 2 }))` returns `'no'`.
  - `metaplex_truncated_is_unknown`: dropping the last byte returns `'unknown'`, and so does `new Uint8Array(10)`.
  - `read_metadata_uses_pda_and_base64`:
    - Serve `{ jsonrpc: '2.0', result: { context: { slot: 1 }, value: { data: [Buffer.from(metaplexBytes({ isMutable: true, creators: 0 })).toString('base64'), 'base64'], owner: 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s', lamports: 1, executable: false, rentEpoch: 0, space: 100 } } }`.
    - `(await readMetadataMutable('6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN')).value` is `'yes'`.
    - The request body's `params[0]` is `'H7efTb73LpehuDBaPqZ81Gc585PDf1bCbtQnVb8JpgB8'`, and `params[1].encoding` is `'base64'`.
  - `read_metadata_missing_account_is_unknown`: serve `{ jsonrpc: '2.0', result: { context: { slot: 1 }, value: null } }`. The value is `'unknown'`.
  - In `tests/rules.test.ts`, add `metadataUpdatable: null` to the `t22` literal.

- [ ] **Step 2: Run** `npx vitest run tests/solana.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement** in `src/lib/solana.ts`:
  - Add one line in `token2022From` for the new field.
  - Write `metaplexIsMutable` as a bounds-checked reader. Start at offset 65 and skip three u32-LE-prefixed strings, then 2 bytes. Read the creators option: if it is 1, skip 4 + 34×n. Skip `primary_sale_happened`, then read `is_mutable`. Any read past the end returns `'unknown'`.
  - Write `readMetadataMutable` as specified under Interfaces.

- [ ] **Step 4: Run** `npx vitest run tests/solana.test.ts tests/rules.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit.** Run the three checks, then commit with the message `feat: read whether a token's name and logo can still change`.

---

### Task 4: Wire both checks into the report

**Files:**
- Modify: `src/lib/report.ts`
- Test: `tests/report.test.ts`

**Interfaces:**
- Consumes `poolLock` (Task 2), `readMetadataMutable` and `Token2022.metadataUpdatable` (Task 3), and the facts fields (Task 1).
- Produces `TokenReport.poolLock: CheckStatus | null`. Its values:
  - `null`: no call was made, either because there is no reference pool or because `launchComplete === false`
  - `'unavailable'`: the call failed
  - `'missing'`: the value is `null`
  - `'checked'`: there is a value
- Produces `facts.sources.pool = src('CoinGecko pool data', `${NET}/pools/${pool.address}`, lockC)`.
- Produces `facts.sources.metadata`. It is `rpcSource` when the answer came from the Token-2022 extension, and otherwise `src('Solana network', 'getAccountInfo (token metadata)', metaC)`.

- [ ] **Step 1: Write the failing tests** in `tests/report.test.ts`, in a new `describe('pool lock and name-change control')`. Reuse the `asOtherTrump` pattern, lifting it to file scope. "Base64 RPC calls" means fetch calls to `rpc.test` whose body has `params[1].encoding === 'base64'`.
  - `unlisted_unlocked_pool_is_caution`: unlisted TRUMP, with the pool route overridden to `locked_liquidity_percentage: "0"`.
    - `r.poolLock` is `'checked'`.
    - The reason codes contain `'unlocked_liquidity'`.
    - `r.facts.sources.pool?.path` ends with `/pools/3C5YE97HADPDxZehYq9Cis8AXr9aNyrUsczKzE1nDbW9`.
  - `not_reported_lock_reads_missing`: listed TRUMP with the default fixture. `r.poolLock` is `'missing'`, and `r.facts.lockedLiquidityPct` is `null`.
  - `lock_failure_unlisted_adds_note`: unlisted TRUMP, with the pool route returning `status(500)`. `r.poolLock` is `'unavailable'`, `r.coverageNote` contains `'Pool lock status unavailable'`, and `r.verdict` is not null.
  - `lock_failure_listed_has_no_note`: listed TRUMP, with the pool route returning 500. `r.coverageNote` does not contain `'Pool lock'`.
  - `launch_phase_skips_pool_lock`: `MINTS.pump`. `r.poolLock` is `null`, and no request path matches `/pools/[^/]+$`.
  - `pump_token2022_metadata_from_extension`: `MINTS.pump`. `r.facts.metadataMutable` is `'no'`, and there are 0 base64 RPC calls.
  - `listed_token_skips_metaplex`: `MINTS.usdc`. There are 0 base64 RPC calls, and `r.facts.metadataMutable` is `'unknown'`.
  - `unlisted_classic_token_reads_metaplex`: unlisted TRUMP. There is exactly 1 base64 RPC call (the fixture router answers with `rpc-missing`). `r.facts.metadataMutable` is `'unknown'`, and `r.coverageNote` does not contain `'Name-change'`.
  - Update `reads pool activity from the existing token response…`: add `` `/api/v3/onchain/networks/solana/pools/${pool.attributes.address}` `` to the expected request paths.

- [ ] **Step 2: Run** `npx vitest run tests/report.test.ts`. Expected: the new tests FAIL.

- [ ] **Step 3: Implement** in `buildTokenReport`. Add two entries to the second `Promise.all`:
  - `pool && facts.launchComplete !== false ? maybe(poolLock(pool.address)) : null`
  - Only when the token is unlisted and known (`facts.listingKnown && !facts.coinId`) and `(rpcMint?.token2022?.metadataUpdatable ?? null) === null`: `maybe(readMetadataMutable(mint))`. Otherwise `null`.

  Set the facts and sources **before** `evaluate()`, as listed under Interfaces. Add the two coverage notes from Global Constraints after `!controlsChecked`:
  - The pool note fires only for unlisted, known tokens when `poolLock === 'unavailable'`.
  - The name note fires only when the Metaplex call was made and `maybe` returned `null`.

  Neither note changes `complete`.

- [ ] **Step 4: Run** `npm test`. Expected: all PASS.

- [ ] **Step 5: Commit.** Run the three checks, then commit with the message `feat: add pool lock and name-change checks to the token report`.

---

### Task 5: `Locked in pool` stat

**Files:**
- Modify: `src/components/TokenResult.tsx` (the `sl-stats` block, around lines 172–181)

**Interfaces:**
- Consumes `report.poolLock`, `f.lockedLiquidityPct`, `f.poolCreatedAt`, `f.sources.pool` and `LOCK_CHECK_MIN_POOL_DAYS` (from `@/lib/rules`). The age is measured against `checkedAt`, the same reference the `Pool age` stat uses.

- [ ] **Step 1: Implement.** Insert `<Stat label="Locked in pool">` right after `Pool size`. Don't render it when `report.poolLock === null`. Its states, first match wins:

  | State | Value | Note |
  |---|---|---|
  | `'unavailable'` | `—` | `Lock status unavailable` |
  | Pool younger than `LOCK_CHECK_MIN_POOL_DAYS` | `—` | `Checked daily, not yet for this pool` |
  | `'missing'` | `—` | `Not reported for this pool type` |
  | `'checked'` | `` `${Math.floor(pct)}%` `` | — |

  When the state is `'checked'` and the pool is old enough, render `<p className="sl-caveat">Locked money can't be pulled from the pool. It doesn't stop holders from selling.</p>` under the `dl`. Add `f.sources.pool` to that block's `SourceNote`. Use only existing `sl-` classes.

- [ ] **Step 2: Verify.** Run `npm run dev`, then use Playwright to load `/t/<mint>` for each of the following:

  | Token | Expected stat |
  |---|---|
  | TRUMP | `—` + `Not reported for this pool type` |
  | USDC | — |
  | `31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump` (PUMP) | Present or absent per its launch state |
  | Fartcoin `9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump` (PumpSwap) | `99%` or `100%` with the caveat |
  | One unlisted token from `/onchain/networks/solana/new_pools` | Per its state |

  Check widths of 320, 390 and 1440 px. There must be no horizontal scroll, and the stat grid must wrap cleanly. Also confirm Review Focus 1: for a token showing three cautions, "not listed" is still visible somewhere on the page. Screenshots go in `.playwright-mcp/`, never into the repo. Stop the dev server.

- [ ] **Step 3: Commit.** Run the three checks, then commit with the message `feat: show locked pool share on the token result`.
