# Token Check — MVP Design (Long Tail hackathon, Consumer Apps track)

- Date: 2026-12-05 (revised the same day after an independent senior review) · Submission deadline: 2026-12-15 · Results: 2026-12-22
- Product name: **Second Look** (chosen by the user on 2026-12-07; repo `solana-second-look`). "Token Check" was the working name and survives only in the design system's name and its `tc-` class prefix.
- Track: Long Tail: Consumer Apps with Coingecko Data (Superteam Earn)
- Status: approved by the user on 2026-12-05, revision approved the same day

## 1. Why

People new to crypto get sent a token by someone (on X, Telegram, Discord, by a friend) and can't tell: **is this the real token, is it safe, and if I had bought on that tip, would I be up or down now — compared with simply holding Bitcoin?** They also find tokens in their wallet they never bought (airdropped spam with phishing names) and don't know what to do with them.

Evidence (researched, see Sources):
- About 76% of tokens newly issued on major Solana DEXes in H1 2025 were classified as rug-pull/scam tokens (SolRugDetector, arXiv 2603.24625; not checked against the original paper).
- Impersonation scams rose about 1,400% year over year in 2025 (Chainalysis, via Cointelegraph).
- About 4.5M Solana wallets were hit by lookalike addresses in 11 months (Bitquery, via CryptoSlate).
- Over 70% of Bitcoin users don't feel confident explaining how it works (GoMining). Newcomers prioritize visible safety measures (Ramp).

Success means:
1. Real people use it during the test week, shown by page-view analytics, "Was this helpful?" answers and the logged unmatched queries.
2. A judge can run it end to end from the README.
3. It passes the track's lens: "could someone new to crypto use it without help?"

## 2. Users

Global crypto newcomers (not Vietnam-specific): people who don't know what a mint, pool or holder is. The Bitcoin-only persona was dropped after review (Bitcoin holders rarely get sent Solana mints); "compared with holding BTC" stays as a feature because it gives newcomers a familiar yardstick.

UI in English, plain words, no jargon. Amounts in the user's local fiat; CoinGecko supports 40+ fiat currencies.

## 3. Goals / Non-goals / Anti-goals

**Goals (MVP)**
1. **Token check**: paste whatever you received, get back a result card in plain language.
2. **Wallet scan (read-only)**: paste a Solana wallet address. The app lists **all** holdings, including zero-value ones, and flags airdropped spam (no value, a link or call to action in the name/symbol), tokens that share a name with a listed token, and tokens that trip a risk rule. Per-token profit/loss is shown only if CoinGecko PnL supports Solana (unconfirmed, see section 9).
3. **Shareable token result links**, with a preview image (OG image) when pasted into X, Telegram or Discord.
4. **Evidence of real use**: Vercel Web Analytics page views, a "Was this helpful? Yes/No" button, and the unmatched-query log.

**Non-goals (outside the MVP)**
Swaps, custody, connecting a wallet (it would contradict our own "don't connect your wallet to unknown sites" advice), an AI chatbot, chains other than Solana (recognized and explained only), Blinks/Actions, user accounts, push notifications.

**Anti-goals (failure even if the code works)**
- Encouraging newcomers to trade memecoins, or any "buy now" call to action.
- Any number that can't be traced to data. No AI-generated text that carries numbers.
- Accusing a token without grounds. Never label anything "scam" or "fake"; state verifiable facts only.
- False alarms on legitimate tokens. Examples: RugCheck marks OFFICIAL TRUMP "danger" because one wallet holds 70.6% (a locked team allocation); a naive same-symbol rule would flag bridged WBTC/ETH on Solana; holder concentration on a pump.fun token is mostly the bonding-curve vault.
- Implying that "Listed on CoinGecko" means safe. Copy says plainly: "Listed means CoinGecko tracks it — not that it is safe."
- Dead ends. No input may end on a blank error page.

## 4. Constraints

- **$0 cost**: free tiers only (section 9).
- **Time**: build window 1–15 Dec. Work is ordered by phase and built as fast as possible.
- **Hackathon rules**:
  - CoinGecko data must be a core part of the product. Must use Solana meaningfully (onchain data counts).
  - Attribute CoinGecko wherever its data is shown, following the attribution guide.
  - Never commit API keys; a leaked key disqualifies the entry.
  - Code must be new work from 1 Dec.
- **Submission**: live app, public GitHub repo, demo video ≤ 3 min, README with setup steps, `.env.example`, "How CoinGecko API is used", "How Solana is used", and 2–4 screenshots.
- **CoinGecko Analyst key** (500k calls, 500 RPM) free until 2026-12-31. Form submitted by the user; key not yet received. The form deadline is 12 Dec, 23:59 UTC — check the key has arrived before then.

## 5. Main flows

### 5.1 Token check
1. The user pastes input. The app classifies it (section 6). Malformed input gets an immediate answer with no API call.
2. For a name or ticker search:
   - Listed tokens first, labeled "Listed on CoinGecko" (with the "not that it is safe" line), ordered by CoinGecko rank.
   - Unlisted tokens with the same name in a collapsed section "Other tokens with this name — not listed on CoinGecko". Their reported pool sizes are never used for ordering (a live search on 5 Dec returned unlisted "Bitcoin" tokens reporting $0.6–1.6B pools).
   - **Never pick on the user's behalf** when there are several matches.
3. The result card contains, in plain words:
   - **Identity**: is this the token CoinGecko lists (`coingecko_coin_id`, `gt_verified`)? If it shares a name with a better-ranked coin, link to that one.
   - **Can you sell it easily**: liquidity of its pools, in the user's fiat; marked "self-reported" for unlisted tokens.
   - **Who holds most of it**: from Token Info `holders.distribution_percentage` (Beta; shown as "may be incomplete"). Hidden while the token is still in its launch phase, because the launchpad vault dominates the numbers.
   - **What the creator can still do**: print more (mint authority), freeze your tokens (freeze authority), take tokens from your wallet (permanent delegate), charge a fee on every transfer (transfer fee), run custom code on transfers (transfer hook), and whether the token can be transferred at all.
   - **Age** of its oldest pool, and whether it is still in its launch phase ("Still in its launch phase — it trades differently until it graduates").
   - **Compared with holding Bitcoin**: percent change of the token vs BTC over 1 / 7 / 30 days (default 7), plus "a [nice round amount ≈ 100 USD in the user's currency] would now be X vs Y". Shown below the risk section, never above it.
4. Every number reveals its source (endpoint and fetch time). Verdicts come from **deterministic rules** (section 7), never from an LLM.
5. A "Was this helpful? Yes / No" control.

### 5.2 Wallet scan (read-only)
1. Paste a wallet address. The app calls CoinGecko *Token Balances by Wallet Address* (network `solana`), which already returns `coingecko_coin_id`, `price_usd`, `value_usd` and `total_reserve_in_usd` per token, so no extra per-token calls. Up to 2 pages at the documented max `per_page`.
2. Each holding gets a light verdict from the same rules using only those fields, plus spam flags: zero or null value with no listing, or a URL / "claim" / "visit" / "airdrop" text in the name or symbol → "Looks like unsolicited spam — don't visit links in its name, don't try to sell it."
3. Each holding links to `/t/<mint>` for the full check.
4. Profit/loss: *PnL by Wallet Address* returns all-time realized/unrealized PnL per token and **no buy timestamps**, so no BTC comparison here (decided, option a). Its docs do not list Solana among supported networks: test on the first day with the Analyst key; if Solana is unsupported, the PnL column is hidden.

### 5.3 Sharing
- Token results have a stable URL `/t/<mint>`, server-rendered, with an OG image matching the card.
- Wallet results live at `/w/<address>`, are **not** indexed, have no OG image, and are shared only via "copy link", because a wallet address is sensitive.
- `/t/<address>` where the address is not a mint (wallet, token account, pool) redirects to the right page.

## 6. Input handling (no dead ends, no silent guesses)

Lessons from live tests on 5 Dec: GeckoTerminal returns 0 results with no explanation for 0x addresses, bc1 addresses, wallet addresses and gibberish; RugCheck shows "Failed to generate report" for a wallet address.

Detection order matters: **Solana base58 validation (32-byte decode) runs before Bitcoin/Tron regexes**, because Solana addresses starting with 1 or 3 (e.g. Wormhole WBTC `3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh`) also look like legacy Bitcoin addresses. Legacy Bitcoin addresses are 26–35 characters.

| Input | Detection | Handling |
|---|---|---|
| Solana mint address | valid 32-byte base58; owner is Token Program or Token-2022 (RPC `getAccountInfo`) | Token check |
| Token account (ATA) | same, parsed type `account` | Resolve to its mint, token check |
| Ticker/name ("$TRUMP") | not an address | Listed: CoinGecko `/search` + Solana platform addresses from `/coins/list?include_platform=true` (cached daily). Unlisted: `/onchain/search/pools?network=solana&include=base_token` base tokens with no coin id |
| Link from pump.fun / dexscreener / birdeye / jup.ag / solscan / geckoterminal / coingecko | domain allowlist; address from **path** first, then only known query keys (`buy`, `outputMint`, `token`, `address`) — never `ref`, `maker` or other keys | Resolve to token, pool, tx or coin |
| Pool address | owner is neither token nor system program | Search pools by address → base token → token check |
| Solana wallet address | System Program owner, or account not yet onchain | Wallet scan |
| Tx signature | base58, 86–88 chars | "This is a transaction, not a token", Solscan link |
| Major non-Solana coin (BTC, ETH) | top-ranked match has no Solana platform | Basic info plus **its listed versions on Solana** |
| Other-chain address (0x…, bc1…/legacy BTC, T…) | format regex, after Solana validation | Name the chain, say the app only checks Solana, point to a Solana version if one exists |
| Mint with no pool and no CoinGecko data | RPC finds the mint, CoinGecko has nothing | Warning "Nothing trades this yet — you may not be able to sell", plus RPC facts |
| NFT | supply 1, decimals 0 | "This is an NFT — not supported" |
| Unknown link | not on the allowlist | **Never fetch** (SSRF protection); warn against connecting a wallet to unknown sites |
| Question / gibberish | matches nothing | "No token found", with examples of what to paste |
| Empty / > 200 chars / odd characters | validation | Gentle error, no API call |

Unmatched queries (normalized string, input type, timestamp — no IP) are stored in a capped Redis list (10k entries). Vercel Hobby keeps runtime logs for only 1 hour, so Redis is the record; a script exports it to JSON.

## 7. Rules (deterministic, context-aware)

Principle: **put numbers in context; don't raise blind alarms.** "Listed" means the token has a `coingecko_coin_id`.

| Condition | Unlisted | Listed |
|---|---|---|
| Honeypot flag set | Warning | Warning |
| Non-transferable (Token-2022) | Warning "You can't sell or send this token" | Warning |
| Default account state frozen (Token-2022) | Warning | Info |
| Permanent delegate (Token-2022) | Warning "The creator can take tokens from your wallet" | Info "The issuer can move tokens — used by regulated stablecoins" |
| Mint authority set | Warning "The creator can still print more" | — |
| Freeze authority set | Warning "Your tokens can be frozen" | Info "The issuer can freeze tokens — common for regulated stablecoins" |
| Transfer fee > 0 (Token-2022) | Caution "Every transfer costs X%" | Caution |
| Transfer hook (Token-2022) | Caution "Custom code runs on every transfer" | Info |
| Same symbol as a better-ranked listed coin | Warning "Same name as [coin], but this is a different token" | Info "Shares a symbol with [coin]; this is a different listed token" |
| No market data | Warning "Nothing trades this yet" | — |
| Pool < 7 days and top-10 > 50%, **launch phase complete** | Warning "New and a few wallets hold most of it" | — |
| Top-10 > 50%, launch phase complete | — | Info "Large holders may be team or treasury wallets" |
| Liquidity < 10,000 USD | Warning "It may be hard to sell" | Caution |
| Liquidity 10,000 to 50,000 USD | Caution "Pool size is self-reported for unlisted tokens" | Caution "It may be hard to sell" (added 2026-12-14) |
| Liquidity ≥ 50,000 USD | Caution "Pool size is self-reported for unlisted tokens" | — |
| Not listed | Caution "Not listed on CoinGecko" | — |
| Still in launch phase | Caution | Caution |

Display levels: **OK / Caution / Warning** (worst reason wins), with up to 3 reasons, warnings first; info items appear under "Good to know". No overall score. Unknown values (`null`, `'unknown'`) never trigger a rule.

Required test cases (results recorded in the README): OFFICIAL TRUMP → not Warning; USDC → OK; a fresh pump.fun token → Warning; WBTC on Solana (listed, symbol shared with a better-ranked coin) → not Warning; PYUSD on Solana (listed Token-2022 with permanent delegate and transfer hook) → not Warning, extensions shown as Info.

## 8. Approaches considered

| Approach | Trade-off | Outcome |
|---|---|---|
| **A. Next.js full-stack on Vercel** | One codebase; server hides the key, renders share pages and OG images, CDN caching. Cost: tied to Vercel | **Chosen** |
| B. Static SPA (Vite) + proxy (Cloudflare Worker) | Cheap, but share pages with OG images need server rendering anyway | Dropped |
| C. FastAPI + separate frontend | Two repos, two deploys; doesn't fit 10 days | Dropped |
| Write a Solana program | Not required; no benefit to users | Dropped |

Product form: **web app**. Telegram bot and Blink are outside the MVP.

Data sources:
- **CoinGecko is the only source for market, holder and wallet data.**
- Jupiter Tokens API dropped (`lite-api.jup.ag` being retired; keyless `api.jup.ag` allows 0.5 RPS; Jupiter tagged TRUMP3, a different same-name token, as `verified` on 5 Dec).
- **Solana RPC (Helius free)** classifies addresses (mint, token account, wallet, other), reads mint authority, freeze authority, supply and **Token-2022 extensions** (from the same `jsonParsed` read), and detects NFTs. This is the Solana-specific risk layer CoinGecko does not cover.

## 9. Architecture & load

The bottleneck is the **CoinGecko quota**, not the server. Goal: N users looking at the same token cost one upstream call. Simplified after review: CDN does most of the work; no global quota counter, no priority classes, no shared Redis cache.

```
Browser
  → Vercel CDN (ISR on /t/[mint], revalidate 60 s, stale-while-revalidate)
  → Next.js server (Fluid Compute)
      1. validate + classify input (no API call if invalid)
      2. per-IP rate limit on /check (Upstash, 20/min)
      3. in-instance LRU cache + in-flight request dedupe + serve-stale on error
      4. circuit breaker: on a CoinGecko 429, stop calling for 30 s and serve stale
  → CoinGecko API · Helius RPC
Redis (Upstash): rate limit, unmatched-query log, helpful-votes only
```

**TTL by data type**

| Data | TTL |
|---|---|
| Token Info (identity, holders) | 15 min |
| Token data (price, liquidity, pools) | 60 s |
| Pool OHLCV, BTC history | 1 h |
| `/coins/list?include_platform=true` | 24 h |
| Name search results | 5 min |
| RPC account data | 24 h |
| Not found | 2 min |
| Wallet scan | 5 min |

**Graceful degradation**
1. Upstream error or open circuit → serve stale with "as of X min ago".
2. No stale data for a new token → show the RPC facts with "Market data loading — retry in N s"; never a verdict from incomplete data.
3. Redis down → app works; only rate limit, logging and votes pause.

**Load check**: a light load test against the uncached `/check` path (where quota is spent), recorded in the README. Testing the CDN-cached page proves little and burns Hobby invocations.

**Deliberately not built**: global quota counter, priority classes, shared L2 cache, queues, microservices, a separate database, WebSockets.

**Free tiers (researched 5 Dec)**

| Service | Free | Risk |
|---|---|---|
| Vercel Hobby | 1M invocations, 4 CPU-hours Active CPU, 100 GB Fast Data Transfer per month; runtime logs kept 1 hour | **Exceeding a limit locks the feature for 30 days.** Non-commercial only |
| Vercel Web Analytics (Hobby) | 50k page-view events/month, **no custom events** | Helpful-votes go to Redis instead |
| Upstash Redis | 500k commands/month, 256 MB | Only rate limit, log and votes use it |
| CoinGecko Analyst | 500k calls, 500 RPM, until 31 Dec | Expires after the hackathon |
| CoinGecko Demo (after 31 Dec) | 10k calls/month; docs say both 30 and 100 RPM | Loses Analyst-only endpoints |
| Helius | 1M credits/month, 10 RPS | Enough |

**After 31 Dec (Demo key only)**: wallet balances, wallet PnL, token OHLCV and top holders require Analyst or above, so the wallet scan shows "temporarily unavailable"; the token check keeps working on Token Info, token data, search, pool OHLCV and `/coins/list`. Controlled by `COINGECKO_PLAN`.

## 10. Build order (agreed with the user)

- Ordered by phase, not by date; each phase starts when the previous one is done. Fixed dates: real-user test before 15 Dec, submission by 15 Dec.
- The app skeleton is deployed to Vercel on day 1; every later task ships to production.
- **Phase 1:** token check live (input handling, rules incl. Token-2022, cache, share links, plain-language UI, mobile, error page, analytics, helpful button). Then start the real-user test.
- **Phase 2:** wallet scan with spam flags (needs the Analyst key), OG image, light load test.
- **Phase 3:** fixes from real feedback, README, demo video (three pastes: a lookalike $TRUMP from Telegram, a pump.fun link with a `ref` parameter, a wallet with airdropped spam), submit. No new features.
- Open: who invites test users and through which channel. Owned by the user.

## 11. Claude's calls (for the user to check)
- Working name "Token Check", English UI.
- Jupiter dropped; CoinGecko + Helius only.
- Three levels OK / Caution / Warning; no overall score.
- Wallet pages not indexed, no OG image; queries logged without IP.
- What-if shows percent change plus a round amount ≈ 100 USD in the user's currency, always next to BTC, below the risk section, neutral colors, "Past moves don't predict future ones."
- Rule thresholds: young pool < 7 days, concentration top-10 > 50%, hard to sell < 10,000 USD (listed tokens: < 50,000 USD since 2026-12-14).
- Simplified architecture (section 9) per the review, keeping concurrency protection via CDN + in-flight dedupe + circuit breaker.

## 12. Left to the builder
- UI follows the **Second Look Design System** (https://claude.ai/artifact/D8xug9LB3Nx3BR5zLUxQtK), adopted 2026-12-07 when the user asked for a full redesign inspired by on-chain explorers such as Arkham: dark desk tokens, IBM Plex, one UV-violet accent, the verdict-coloured case rail, a fact-built summary paragraph, a stat strip and evidence panels (components SearchField, Chip, VerdictMark, CaseHeader, StatStrip, Panel, Rows, BtcCompare, TokenList, Notice, HelpfulVote; screens Home, Token desktop, Token phone, Wallet). It replaces the earlier Token Check Design System (https://claude.ai/artifact/PcPmzxonpWK8uroRdjm6d2).
- Fiat list and region guess (browser locale).
- Load-test script, README content, demo video.

## Sources
- Hackathon and tracks: https://superteam.fun/earn/hackathon/long-tail
- CoinGecko docs (read 5 Dec): Token Info https://docs.coingecko.com/reference/token-info-contract-address · Wallet Balances https://docs.coingecko.com/reference/wallet-token-balances · Wallet PnL https://docs.coingecko.com/reference/wallet-pnl · Coins List https://docs.coingecko.com/reference/coins-list · Search pools https://docs.coingecko.com/reference/search-pools · Pool OHLCV https://docs.coingecko.com/reference/pool-ohlcv-contract-address · Pricing https://www.coingecko.com/en/api/pricing
- Vercel Hobby https://vercel.com/docs/plans/hobby · Web Analytics pricing https://vercel.com/docs/analytics/limits-and-pricing
- Upstash https://upstash.com/docs/redis/overall/pricing · Helius https://www.helius.dev/docs/billing/plans · Jupiter migration https://developers.jup.ag/docs/portal/migration
- User evidence: https://arxiv.org/html/2603.24625v1 · https://cointelegraph.com/news/crypto-scams-2025-ai-impersonation-fraud-chainalysis · https://cryptoslate.com/fake-payment-addresses-targeted-4-5-million-solana-wallets-study-finds/ · https://beincrypto.com/bitcoin-users-survey-gomining
