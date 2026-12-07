# Home and Result Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the result page and the home page read as a real product: real token identity, numbers inside reasons, an address check for lookalikes, a holder bar, a chart against Bitcoin, and an explorer-style home page with live CoinGecko context.

**Architecture:** Extend the CoinGecko normalizers so `TokenReport` carries a `profile` (identity, holders, 24h move) and a `series` (token vs Bitcoin, rebased). Pure helpers (`formatUsd`, `addressDiff`, `rebasedSeries`, home-feed summarizers, `isDisplaySafe`) carry the logic and the tests; React components only render. The home page becomes ISR (`revalidate = 300`) fed by two new CoinGecko calls.

**Tech Stack:** Next.js 16 App Router (classic ISR), TypeScript, Vitest, existing `sl-` CSS from the Second Look Design System.

**Spec:** `docs/superpowers/specs/2026-12-07-home-and-result-redesign.md` (parent: `docs/superpowers/specs/2026-12-05-long-tail-token-check-design.md`)

## Global Constraints

- All files in English; UI copy sentence case; no "scam", "fake", "rug", "buy"; no green/red for prices; "Listed on CoinGecko" always followed by "Listed means CoinGecko tracks it, not that it is safe."; Bitcoin comparison ends with "Past moves don't predict future ones."
- Avoid the "word — fragment" em-dash join in new copy; use full stops or commas.
- No new CoinGecko calls on the result page. Home: exactly `trendingPools()` and `newPools()`, TTL 300 s, page `revalidate = 300`.
- Tests never hit live APIs: fixtures in `tests/fixtures/` (new: `cg-trending-pools.json`, `cg-new-pools.json`).
- Every displayed number keeps a source line.
- Live names shown only through `isDisplaySafe()`.

## Review Focus

1. **Missing profile fields** (no `image_url`, no `holders`, null `description`, unlisted token): the page renders with letter logo and hides what is missing; no "undefined", no empty links. Test: Task 1 `profile_handles_missing_fields`.
2. **sameNameAs mint equal to the token's own mint, or null:** no address check shown. Test: Task 2 `address_diff_identical` and Task 3 render rule `showAddressCheck`.
3. **Home feed busy or failing:** home still renders hero, search and static sections; live parts hidden. Test: Task 4 `home_feed_busy_is_null`.
4. **Offensive or very long names in live feeds:** skipped, not shown. Test: Task 4 `unsafe_names_skipped`.
5. **Series with fewer than 2 candles** (fresh token): chart panel hidden. Test: Task 1 `rebased_series_short_is_null`.

---

## File Structure

```
src/lib/format.ts        formatUsd (pure)
src/lib/address.ts       addressDiff (pure)
src/lib/whatif.ts        + rebasedSeries
src/lib/coingecko.ts     TokenInfo/TokenData normalizers extended; + trendingPools, newPools
src/lib/types.ts         + TokenProfile, Distribution, PoolRow
src/lib/report.ts        TokenReport + profile, series
src/lib/rules.ts         reason texts with numbers
src/lib/summary.ts       copies-address sentence, no pool sentence
src/lib/home.ts          isDisplaySafe, trendingRows, repeatedName, newTokenStats, getHomeFeed
src/components/          AddressCheck, HolderBar, PriceChart (replaces BtcCompare), TokenResult rebuilt, Home sections
src/app/page.tsx         home (ISR 300)
src/app/globals.css      + sl- classes for the new pieces
```

### Task 1: Profile, holders and series in the report

**Files:** `src/lib/types.ts`, `src/lib/coingecko.ts`, `src/lib/whatif.ts`, `src/lib/report.ts`, tests `tests/coingecko.test.ts`, `tests/whatif.test.ts`, `tests/report.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Distribution = { top10: number; next10: number | null; next20: number | null; rest: number | null }
  type TokenProfile = { imageUrl: string | null; description: string | null; website: string | null; twitter: string | null;
    holdersCount: number | null; distribution: Distribution | null; priceChange24h: number | null }
  // TokenInfo gains: imageUrl, description (first sentence, ≤ 160 chars), website, twitter, holdersCount, distribution
  // TokenData gains: priceChange24h (pools[0] price_change_percentage.h24)
  function rebasedSeries(tokenCandles, btcPrices, maxDays = 30): { days: number; token: number[]; btc: number[] } | null
  // TokenReport gains: profile: TokenProfile | null; series: ReturnType<typeof rebasedSeries>
  ```
  `rebasedSeries`: sort candles ascending, keep those within `maxDays` of the last, token[i] = close/close0*100, btc[i] = BTC price closest to candle time / first *100; `null` under 2 candles. `image_url` containing `missing` → null. `website` = first `websites` entry; `twitter` = handle without `@`.

- [ ] **Step 1: Failing tests:** `profile_from_trump_info` (imageUrl starts `https://coin-images.coingecko.com`, holdersCount 694148, distribution `{top10: 88.0693, next10: 2.7467, next20: 2.779, rest: 6.405}`, website `https://gettrumpmemes.com`, twitter `realDonaldTrump`, description starts `TRUMP is a politics-themed`); `profile_handles_missing_fields` (pump info: distribution null, holdersCount null, no crash); `price_change_24h` (TRUMP data: −1.36); `rebased_series_starts_at_100` (token[0] === 100, btc[0] === 100, lengths equal, days ≤ 30); `rebased_series_short_is_null`; `report_has_profile_and_series` (TRUMP report).
- [ ] **Step 2:** `npm test` → those FAIL. **Step 3:** implement. **Step 4:** `npm test` → all PASS.
- [ ] **Step 5:** Commit `feat: token profile, holders and rebased series in the report`.

### Task 2: Numbers in reasons, address diff, summary

**Files:** `src/lib/format.ts`, `src/lib/address.ts`, `src/lib/rules.ts`, `src/lib/summary.ts`, tests `tests/format.test.ts`, `tests/address.test.ts`, `tests/rules.test.ts`, `tests/summary.test.ts`

**Interfaces:**
- Produces: `formatUsd(n: number): string` (`4422 → "$4,422"`, `4_250_000 → "$4.3M"`, `0.73 → "$0.73"`, `1_500 → "$1,500"`, ≥ 100,000 compact 1 decimal); `addressDiff(a: string, b: string): { prefix: number; suffix: number; same: boolean }` (common leading and trailing characters, not overlapping).
- Reason texts (exact): `hard_to_sell` → `Its pools hold ${formatUsd(liq)}, so it may be hard to sell`; `young_concentrated` → `New, and 10 wallets hold ${round(top10)}% of it`; `listed_concentrated` → `10 wallets hold ${round(top10)}%. For listed tokens these are usually team, treasury or exchange wallets`; `same_name` unlisted → `Same name as ${name} (rank ${rank}), but this is a different token`, listed → `Shares a symbol with ${name} (rank ${rank}); this is a different listed token`; `unverified_pool_size` → `Pool size (${formatUsd(liq)}) is self-reported for unlisted tokens`.
- Summary: unlisted with `sameNameAs` → `This is not the ${other} that CoinGecko lists. It only shares its name.` or, when `addressDiff(address, sameNameAs.mint)` has prefix ≥ 4 and suffix ≥ 4, `…It copies the name and the first and last characters of its address.`; the thin-pool sentence is removed.

- [ ] **Step 1: Failing tests:** `format_usd_cases` (the five values above); `address_diff_lookalike` (`6p6xAAAAGiPN` vs `6p6xBBBBGiPN` → prefix 4, suffix 4, same false); `address_diff_identical` (same true); rules: `hard_to_sell_has_amount` (liq 4422 → text contains `$4,422`), `concentration_has_percent` (top10 95, young → contains `95%`), `same_name_has_rank`; summary: update `unlisted_same_name_launch_phase_hard_to_sell` to the new wording and no pool sentence; add `summary_copied_address` (sameNameAs.mint shares 4+4 with address → contains `first and last characters`).
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: reasons carry numbers, address diff, sharper summary`.

### Task 3: Result page rebuild

**Files:** `src/components/TokenResult.tsx`, create `AddressCheck.tsx`, `HolderBar.tsx`, `PriceChart.tsx` (client: currency for the $100 line), delete `BtcCompare.tsx` and `periodsToShow` if unused; `src/app/globals.css`

**Interfaces:**
- Consumes: Task 1 `report.profile`, `report.series`; Task 2 `addressDiff`, `formatUsd`.
- Render rules: `showAddressCheck = !!f.sameNameAs?.mint && f.sameNameAs.mint !== f.address`; holder panel when `profile.distribution` or `top10Pct`; chart when `series`; "Good to know" only when notes exist; no "Can you sell it easily" panel.
- Layout (from the mockup Desktop flow): case header (identity left, price block right with 24h move and Updated time) → AddressCheck (when shown) → stat strip (Pool size, Holders, Top 10 hold, Trading for; one source line below) → grid: What the creator can still do (7) | PriceChart (5); Who holds it (HolderBar) (7) | Good to know (5) → footer (vote, currency, attribution).

- [ ] **Step 1:** Implement components and CSS (`sl-address-check`, `sl-holders`, `sl-chart` in globals.css using existing tokens).
- [ ] **Step 2:** `npx tsc --noEmit`, `npx eslint src`, `npm test`, `npm run build` → clean.
- [ ] **Step 3:** `npm run dev`; check `/t/<TRUMP>` (logo, links, price + 24h, holder bar with 694,148, chart, no selling panel), `/t/<USDC>`, a fresh pump token, and a same-name unlisted token from `/check?q=trump` (address check if its mint shares ends, else only the reason with rank); 360×800 has no horizontal overflow.
- [ ] **Step 4:** Commit `feat: result page with identity, address check, holder bar and chart`, push, verify production `/t/<TRUMP>` 200.

### Task 4: Home feed data

**Files:** `src/lib/coingecko.ts`, `src/lib/types.ts`, create `src/lib/home.ts`, test `tests/home.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type PoolRow = { address: string; name: string; symbol: string; listed: boolean; reserveUsd: number | null; change24h: number | null; createdAt: number | null }
  function trendingPools(): Promise<Cached<PoolRow[] | null>>   // /onchain/networks/solana/trending_pools?include=base_token&duration=24h, TTL 300
  function newPools(): Promise<Cached<PoolRow[] | null>>        // /onchain/networks/solana/new_pools?include=base_token, TTL 300
  function isDisplaySafe(text: string): boolean                  // blocklist + length ≤ 32 + no URL
  function trendingRows(rows: PoolRow[], n = 5): PoolRow[]       // safe names only, first n
  function repeatedName(rows: PoolRow[]): { name: string; tokens: PoolRow[] } | null  // most-repeated safe name (case-insensitive) with ≥ 2 distinct addresses
  function newTokenStats(rows: PoolRow[]): { count: number; minutes: number }        // distinct base tokens, span first→last createdAt rounded up, min 1
  type HomeFeed = { trending: PoolRow[]; unlistedTrending: number; trendingTotal: number; stats: ReturnType<typeof newTokenStats>; repeated: ReturnType<typeof repeatedName>; fetchedAt: number }
  function getHomeFeed(): Promise<HomeFeed | null>               // any failure → null
  ```
  `PoolRow.address` is the base token's mint; `listed` = base token has `coingecko_coin_id`.

- [ ] **Step 1: Failing tests:** `trending_rows_from_fixture` (5 rows, includes `USELESS` listed, `Blip` not listed, change24h 678.357 for Blip); `new_token_stats_fixture` (count ≥ 30, minutes 2); `repeated_name_fixture` (name `unplug` case-insensitive or `prian`, ≥ 2 distinct addresses); `unsafe_names_skipped` (`isDisplaySafe('Bugz is a Cuck') === false`, `isDisplaySafe('visit claim.xyz') === false`, `isDisplaySafe('USELESS COIN') === true`, 40-char name false); `home_feed_busy_is_null` (trending 429 → null).
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: home feed from trending and new Solana pools`.

### Task 5: Home page

**Files:** `src/app/page.tsx`, create `src/components/home/*.tsx` as needed, `src/app/globals.css`

**Interfaces:**
- Consumes: Task 4 `getHomeFeed`, `formatUsd`, `pct` (whatif).
- `export const revalidate = 300`. Sections and copy exactly as the mockup HomeDesktop artboard; live numbers from `HomeFeed` with "Live from CoinGecko, HH:MM UTC"; feed null → hero without numbers, search card without trending list, repeated-name section hidden. Trending rows link to `/t/<mint>`. Nav anchors `#how`, `#faq`.

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** tsc, eslint, test, build → clean; build lists `/` with revalidate.
- [ ] **Step 3:** dev check at 1440 and 360: no overflow, numbers present, trending rows open checks.
- [ ] **Step 4:** Commit `feat: explorer-style home page with live context`, push, verify production `/` 200 and `x-vercel-cache` HIT on a second request.
