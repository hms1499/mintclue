<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# MintClue: guide for every coding agent

This file is the single source of instructions for all agents (Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot and others). Tool-specific files (`CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`) only point here; put shared rules in this file, never in theirs. `next dev` rewrites only the marked blocks above; everything outside them is safe to edit. Commit the marked blocks when they change instead of reverting them.

MintClue is a plain-language second opinion on any Solana token (Next.js App Router, TypeScript, Vitest). Read the context before changing behaviour or UI:

- `PRODUCT.md`: users, purpose, positioning, constraints.
- `DESIGN.md` (with `.impeccable/design.json`): the Blueprint design system. UI must follow it.
- `docs/`: research, specs and plans.

## Commands

- `npm run dev`, `npm run lint`, `npm test`, `npm run build`.

## Workflow

- Commit straight to `main`; there is no CI. Before every commit, run `npm run lint && npm test && npm run build`. All three must pass.
- Pushing `main` auto-deploys to production on Vercel. Never push unless asked.
- Commits: Conventional Commits, lowercase summary, no scope (`feat: wallet scan with spam flags`).
- Docs and code in English.

## Working alongside other agents

- Several agents may work on this repo. Run `git status` and `git pull` before starting; commit small, self-contained changes so another agent can pick up from a clean tree.
- Don't run `npm run build` while `next dev` is running: both write `.next/`, and macOS then leaves duplicate files such as `.next/types/routes.d 2.ts` that break `tsc`. Stop the dev server first; if it already happened, delete `.next/`.
- Keep scratch output out of the repo (screenshots, logs, mocks). `.playwright-mcp/`, `.superpowers/` and `.env*` are gitignored; never commit secrets.

## Product rules (from `PRODUCT.md`; they apply to code and to UI copy)

- Never label a token "scam" or "fake". State verifiable facts only.
- Verdicts (No red flags found / Caution / Warning) come from deterministic rules in `src/lib/rules.ts`, never from an LLM.
- Every number shows its source. Attribute CoinGecko wherever its data appears.
- No buy/sell call to action and no trade, swap or referral links. No wallet connection.
- "Listed on CoinGecko" must never read as "safe".
- Use free tiers only ($0 budget). Don't add paid services.

## Design rules (from `DESIGN.md`)

- Tokens live as CSS variables in `src/app/globals.css`; components use the existing `sl-` classes. Reuse them before adding new ones, and add new values to `DESIGN.md` when they are intentional.
- Fonts: Geist (400/500) and Geist Mono via `next/font` in `src/app/layout.tsx`. The share image (`src/app/t/[mint]/opengraph-image.tsx`) loads self-hosted Geist from `assets/fonts/`.
- A verdict always shows a word and a shape, never colour alone. No eyebrow labels above headings.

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
