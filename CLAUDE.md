# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Workflow

- Commit straight to `main`; there is no CI. Before every commit, run `npm run lint && npm test && npm run build`. All three must pass.
- Pushing `main` auto-deploys to production on Vercel. Never push unless asked.
- Commits: Conventional Commits, lowercase summary, no scope (`feat: wallet scan with spam flags`).
- `AGENTS.md` is rewritten by `next dev`. Commit its changes instead of reverting them.

## Product rules (from `PRODUCT.md`; they apply to code and to UI copy)

- Never label a token "scam" or "fake". State verifiable facts only.
- Verdicts (OK / Caution / Warning) come from deterministic rules in `src/lib/rules.ts`, never from an LLM.
- Every number shows its source. Attribute CoinGecko wherever its data appears.
- No buy/sell call to action and no trade, swap or referral links. No wallet connection.
- "Listed on CoinGecko" must never read as "safe".
- Use free tiers only ($0 budget). Don't add paid services.

## Architecture notes

- External data comes only from the CoinGecko API (GeckoTerminal data goes through CoinGecko's `/onchain/...` endpoints) and Solana RPC through `@solana/kit`. Env access goes through `getConfig()` in `src/lib/config.ts`. The only exception is Redis in `src/lib/redis.ts`, which also accepts `KV_REST_API_URL` / `KV_REST_API_TOKEN`.
- `COINGECKO_PLAN=analyst` switches to the pro API base URL and header; any other value uses demo.
- Wrap fetches in `getOrFetch` from `src/lib/cache.ts`. It is an in-memory LRU that merges duplicate in-flight requests and serves stale data when a fetch fails. After a 429, CoinGecko calls are blocked for 30 seconds with a `BusyError`.
- Redis (Upstash) is optional. Without it, rate limiting, the unmatched-query log and votes are skipped, and nothing breaks. Keep it that way.
- Caching uses classic ISR (route `export const revalidate`), not Cache Components.
- Modules that touch keys or network start with `import 'server-only'`.

## Tests

- Vitest. Tests live only in `tests/<module>.test.ts`; nothing is colocated in `src/`.
- Network is mocked with the fixture-backed `fetch` in `tests/helpers/fixtures.ts`, which replays `tests/fixtures/cg-*.json` and `rpc-*.json`. Never hit live APIs in tests.
- `server-only` is aliased to `tests/stubs/empty.ts` in `vitest.config.mts`.
- Re-record fixtures with `npx tsx scripts/capture-fixtures.ts` (about 25 CoinGecko calls). Run it only when asked.
