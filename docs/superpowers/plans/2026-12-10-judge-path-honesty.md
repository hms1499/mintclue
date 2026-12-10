# Judge-path honesty Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two honest sentences: a Demo key says wallet scan is off for this data plan, and a `No red flags found` report says what the check cannot see.

**Architecture:** Copy lives next to the code that decides the case. `okLimit` in `src/lib/summary.ts` returns the caveat only for level `ok`. `WALLET_PLAN_NOTICE` in `src/lib/wallet.ts` is the Demo-plan notice. The pages render those strings and do not invent their own.

**Tech Stack:** Next.js App Router, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-judge-path-honesty.md`

## Global Constraints

- Before every commit, run `npm run lint && npm test && npm run build`. Stop `next dev` before `build` so the two do not write `.next/` together.
- Commits: Conventional Commits, lowercase summary, no scope. Commit straight to `main`. Do not push.
- UI copy in English. Never write "scam", "fake" or "safe".
- Do not add a CoinGecko call, a rule, or a verdict change.
- Tests live in `tests/<module>.test.ts` and never hit live APIs.

## Review Focus

1. **Caution, Warning and Check incomplete.** A newcomer on a Warning page must still see the finding, not the OK caveat. `okLimit` returns `null` for `caution`, `warning` and `incomplete`. Pinned in Task 1.
2. **A Demo wallet that is also rate-limited.** Busy and plan-off are different notices. The plan notice renders only for `{ unavailable: true }`. A thrown `BusyError` still renders `Busy. Try again in N seconds`. Pinned by leaving the busy branch in `src/app/w/[address]/page.tsx` untouched, and by Task 2 asserting the plan title does not contain `temporarily`.
3. **An OK report whose finding already names issuer powers** (USDC can still print and freeze). The caveat is a second line under that finding, not a replacement. Task 1's page step places it after the finding.
4. **The share image of an OK token.** It keeps the finding sentence and does not add the caveat. Task 1 does not edit `opengraph-image.tsx`.
5. **A listed token with `No red flags found`.** The caveat still shows. "Listed" is not an exception. `okLimit('ok')` does not take a coin id.

---

### Task 1: OK caveat

**Files:**
- Modify: `src/lib/summary.ts`
- Modify: `src/components/TokenResult.tsx` (the block under `h1#finding`, around the listed caveat)
- Modify: `src/app/page.tsx` (the FAQ entry `What does “No red flags found” cover?`)
- Test: `tests/summary.test.ts`

**Interfaces:**
- Consumes: `verdict?.level` already computed in `TokenResult` as `level` (`'ok' | 'caution' | 'warning' | 'incomplete'`).
- Produces: `export const OK_LIMIT: string` and `export function okLimit(level: 'ok' | 'caution' | 'warning' | 'incomplete'): string | null` from `src/lib/summary.ts`.

- [x] **Step 1: Write the failing test**

Add to `tests/summary.test.ts`:

```ts
test('ok_limit_only_on_ok', () => {
  expect(OK_LIMIT).toBe("These checks don't see who can pull the pool, who bought in the first moments, or custom program code.");
  expect(okLimit('ok')).toBe(OK_LIMIT);
  expect(okLimit('caution')).toBeNull();
  expect(okLimit('warning')).toBeNull();
  expect(okLimit('incomplete')).toBeNull();
});
```

Import `OK_LIMIT` and `okLimit` from `@/lib/summary`.

- [x] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/summary.test.ts -t ok_limit_only_on_ok`

Expected: FAIL, `OK_LIMIT` is not exported.

- [x] **Step 3: Add `OK_LIMIT` and `okLimit` in `src/lib/summary.ts`**

`OK_LIMIT` is the exact sentence from the test. `okLimit` returns `OK_LIMIT` when `level === 'ok'`, otherwise `null`.

In `TokenResult`, when `okLimit(level)` is non-null, render it as `<p className="sl-caveat">` immediately after the finding `h1` and before the listed-token caveat.

In `src/app/page.tsx`, set the FAQ answer for `What does “No red flags found” cover?` to:

`${OK_LIMIT} “Check incomplete” means some data needed for a verdict is missing.`

Do not edit `src/app/t/[mint]/opengraph-image.tsx`.

- [x] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/summary.test.ts`

Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add src/lib/summary.ts src/components/TokenResult.tsx src/app/page.tsx tests/summary.test.ts
git commit -m "$(cat <<'EOF'
fix: state what a clear token check cannot see

EOF
)"
```

The pre-commit gate is `npm run lint && npm test && npm run build` with `next dev` stopped.

---

### Task 2: Demo wallet notice

**Files:**
- Modify: `src/lib/wallet.ts` (next to `buildWalletReport`)
- Modify: `src/app/w/[address]/page.tsx` (the `unavailable` Notice only)
- Test: `tests/wallet.test.ts`

**Interfaces:**
- Consumes: the existing `{ unavailable: true }` branch. Do not change `buildWalletReport`'s return type.
- Produces: `export const WALLET_PLAN_NOTICE: { title: string; body: string }` from `src/lib/wallet.ts`.

- [x] **Step 1: Write the failing test**

In `tests/wallet.test.ts`, extend `demo_unavailable` so that after the report assertion it also expects:

```ts
expect(WALLET_PLAN_NOTICE).toEqual({
  title: 'Wallet scan is not available on this data plan.',
  body: 'Paste a token address to check one token.',
});
```

Import `WALLET_PLAN_NOTICE` from `@/lib/wallet`.

- [x] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/wallet.test.ts -t demo_unavailable`

Expected: FAIL, `WALLET_PLAN_NOTICE` is not exported.

- [x] **Step 3: Export `WALLET_PLAN_NOTICE` and render it**

Define the constant with the title and body from the test. In `src/app/w/[address]/page.tsx`, the Notice for `'unavailable' in report` uses `WALLET_PLAN_NOTICE.title` and `WALLET_PLAN_NOTICE.body`. Leave the `busy > 0` Notice as it is.

- [x] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/wallet.test.ts`

Expected: PASS. `demo_unavailable` still asserts `fetch` was not called.

- [x] **Step 5: Commit**

```bash
git add src/lib/wallet.ts src/app/w/[address]/page.tsx tests/wallet.test.ts
git commit -m "$(cat <<'EOF'
fix: say wallet scan is off on the demo plan

EOF
)"
```

The pre-commit gate is `npm run lint && npm test && npm run build` with `next dev` stopped.

---

### Task 3: Judge-path smoke

No new code unless a check below fails. If every check passes, do not commit.

Stop `next dev` if it is running, then start it again and open the app.

- [x] Home: the search box is usable. Open the BONK lookalike example. The verdict and the two addresses are on screen at 390px width without horizontal scrolling.
- [x] USDC mint `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`: if the verdict is `No red flags found`, the OK caveat is under the finding. If the verdict is Caution or Warning, the caveat is absent.
- [x] Paste `0xdAC17F958D2ee523a2206206994597C13D831ec7` on `/check`. The page says it is an Ethereum-style address.
- [x] Open `/w/` plus any valid Solana wallet address while `COINGECKO_PLAN` is `demo` (or unset). The notice is `Wallet scan is not available on this data plan.` The page is not the generic error screen.
- [x] If a check fails, fix that case only, re-run `npm run lint && npm test && npm run build`, and commit with `fix:` and a lowercase summary. Otherwise stop.
