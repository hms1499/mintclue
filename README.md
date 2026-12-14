<p align="center">
  <img src="docs/images/mark.svg" alt="MintClue" width="88">
</p>

<h1 align="center">MintClue</h1>

<p align="center">
  <b>See what a token really is.</b><br>
  A plain-language second opinion on any Solana token: paste what you were sent, get a verdict with the reasons and the numbers behind them.
</p>

<p align="center">
  <a href="https://mintclue.vercel.app">Live app</a> ·
  <a href="#try-it-in-one-minute">Try it</a> ·
  <a href="#how-the-verdict-is-made">How the verdict is made</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#quick-start">Run it yourself</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/network-Solana%20mainnet-5A3FD0.svg" alt="Solana mainnet">
  <img src="https://img.shields.io/badge/data-CoinGecko%20API-1F1D2B.svg" alt="CoinGecko API">
  <img src="https://img.shields.io/badge/Next.js-16-1F1D2B.svg" alt="Next.js 16">
  <img src="https://img.shields.io/badge/wallet%20connection-none-655d4f.svg" alt="No wallet connection">
</p>

<p align="center"><img src="docs/images/home.jpg" alt="The MintClue home page: a search box for an address, ticker or link, with example inputs" width="880"></p>

> **Note for judges** (Long Tail: CoinGecko API Hackathon on Solana, track **Consumer Apps**). Everything runs live on Solana mainnet data. No sign-up, no wallet connection, nothing to install: open [mintclue.vercel.app](https://mintclue.vercel.app) and paste one of the inputs in [Try it in one minute](#try-it-in-one-minute). Verdicts come from deterministic rules in [`src/lib/rules.ts`](src/lib/rules.ts), never from an LLM, and every number on the page names its source.

## What is MintClue?

Someone sends you a Solana token on X, Telegram or Discord, or one turns up in your wallet that you never bought. To find out what it is you would need to know what a mint, a pool and a holder are, and read three explorers that all sit next to a Swap button.

MintClue answers in plain words. Paste an address, a ticker or a pump.fun, Jupiter or DexScreener link. You get one verdict (**No red flags found**, **Caution** or **Warning**), the finding as a sentence, and the facts behind it: what the issuer can still do, who holds the supply, how big and how old the main pool is, and how the price did next to simply holding Bitcoin.

MintClue never calls a token a "scam" or "fake": it states facts you can check. "Listed on CoinGecko" means CoinGecko tracks it, not that it is safe. **This is not financial advice**, and there is nothing to buy here.

## What makes it different

| | |
| --- | --- |
| **No stake in the trade** | No swap button, referral link or wallet connection anywhere. MintClue gains nothing if you buy. |
| **Context over alarm** | Rules differ for listed and unlisted tokens. Concentrated holders on a listed token are explained (usually team, treasury or exchange wallets), not flagged. |
| **Lookalikes shown, not told** | When a token shares a ticker with a listed one, the two addresses sit one above the other with the differing characters underlined. |
| **No dead ends** | Every input ends in an answer and a next step: tickers, links, wallet addresses, transactions, other-chain addresses. |

## What you can do

| | |
| --- | --- |
| **Check a token** | Paste an address, ticker or link. Get the verdict, the finding, the reasons with their sources, what the issuer can still do (mint, freeze, Token-2022 extensions), the holder split, the main pool and its trading activity. |
| **Pick the right one** | A ticker shared by many tokens lists the CoinGecko-listed ones by rank, the unlisted ones folded below, and a box to paste the address you were sent. |
| **Compare a lookalike** | Open a token that only shares a ticker and MintClue lays its address under the listed token's, with the differences marked. |
| **See it next to Bitcoin** | What $100 put in would be worth now, next to the same $100 in Bitcoin, over the periods the price history fully covers. |
| **Scan a wallet** | Paste a wallet address. Tokens that need a look (copies of top coins, unsolicited airdrops, names mixing Latin with Greek or Cyrillic letters) come first, then the holdings. Read-only; wallet pages are not indexed. |
| **Share a result** | Every token result has a `/t/<mint>` URL with a preview card for X, Telegram and Discord. |

## Try it in one minute

| Paste this | What you should see |
|---|---|
| `$TRUMP` | Listed and unlisted tokens sharing the name. Open an unlisted one: its address sits under the listed token's, with the differing characters underlined. |
| `https://pump.fun/coin/31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump` | The token behind the link (the `ref` and wallet parts of a link are ignored), with its verdict, reasons and sources. On 14 Dec 2026: **Caution**, because its main trading pool is small, even though CoinGecko lists it. |
| `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` (USDC) | A listed stablecoin: the issuer can still print and freeze it, explained as usual for stablecoins rather than raised as an alarm. |
| `BonkUg9t46HnxF4erZzmnB4Ae6oEcDS4V66zqUoUhwWY` | **Warning**: not the Bonk listed on CoinGecko, only the same ticker, with both addresses compared. |
| Any Solana wallet address | Tokens that need a look first, then holdings. Not indexed, no share image. |
| An Ethereum, Bitcoin or Tron address, or a transaction signature | A short explanation of what it is and what to paste instead. |

## A look inside

<table>
  <tr>
    <td><img src="docs/images/lookalike.jpg" alt="A Warning result for a token that only shares the Bonk ticker, with the two addresses compared" width="430"></td>
    <td><img src="docs/images/choices.jpg" alt="Search results for $TRUMP: listed tokens by CoinGecko rank, unlisted ones folded below" width="430"></td>
  </tr>
  <tr>
    <td align="center"><b>Lookalike</b>: the finding first, the addresses compared</td>
    <td align="center"><b>Which one did you mean?</b> Listed by rank, unlisted folded</td>
  </tr>
  <tr>
    <td><img src="docs/images/token-listed.jpg" alt="The USDC result: no red flags found, with the issuer's powers explained for a stablecoin" width="430"></td>
    <td><img src="docs/images/share-card.png" alt="The share card for the Bonk lookalike: verdict, finding and both addresses" width="430"></td>
  </tr>
  <tr>
    <td align="center"><b>Context over alarm</b>: a stablecoin's powers, explained</td>
    <td align="center"><b>Share card</b>: the preview on X, Telegram and Discord</td>
  </tr>
</table>

<p align="center"><img src="docs/images/mobile.jpg" alt="The Bonk lookalike result on a phone" width="300"><br><sub>Built for the phone first: most people open a token from a chat app.</sub></p>

## How the verdict is made

Verdicts come from deterministic rules in [`src/lib/rules.ts`](src/lib/rules.ts), never from an LLM. Each reason shows its number and its source.

| Fact | Unlisted token | Listed token |
|---|---|---|
| Flagged as possibly unsellable, non-transferable | Warning | Warning |
| Creator can still mint | Warning | not shown |
| Tokens can be frozen, default frozen, permanent delegate (Token-2022) | Warning | Note |
| Transfer fee | Caution | Caution |
| Transfer hook | Caution | Note |
| Shares a ticker with a better-ranked listed coin | Warning | Note |
| No pool found | Warning | not shown |
| Top 10 holders > 50%, pool under 7 days old | Warning | Note |
| Top 10 holders > 50%, older or unknown pool | Caution | Note |
| Main pool under $10,000 | Warning | Caution |
| Main pool $10,000 to $50,000 | Caution (size is self-reported) | Caution |
| Main pool $50,000 or more | Caution (size is self-reported) | not shown |
| Less than half of the main pool is locked (pool at least a day old) | Caution | shown as a number, not a reason |
| Creator can still change the name and logo | Caution | not shown |
| Not listed on CoinGecko | Caution | — |
| Still in its launch phase (e.g. pump.fun bonding curve) | Caution | Caution |

Level: any warning → **Warning**; else any caution → **Caution**; else **No red flags found**. If a data source is missing or stale, a clean result reads "Check incomplete" instead.

A verdict always shows a word and a shape (✓ circle, ◆ diamond, ▲ triangle), never colour alone.

Not checked: who controls pool money that isn't locked, who bought in the first moments, and custom program code. A "No red flags found" result says so on the page.

## How Coingecko API is used

CoinGecko is the source of every market number on the site. All calls run on the server in [`src/lib/coingecko.ts`](src/lib/coingecko.ts), so the key never reaches the browser. On-chain paths below start with `/onchain/networks/solana` unless shown in full.

| Endpoint | What MintClue takes from it |
|---|---|
| `/tokens/{mint}/info` | Whether CoinGecko lists the token, its name, logo and links, the holder split and count, the honeypot flag, launchpad status |
| `/tokens/{mint}?include=top_pools` | Price, and the main pool: size, age, 24h volume, sells and last trade |
| `/pools/{pool}` | Share of the pool that is locked |
| `/pools/{pool}/ohlcv/day` and `/coins/bitcoin/market_chart` | The comparison with Bitcoin |
| `/search` and `/coins/list?include_platform=true` | The listed token behind a ticker and its Solana address, for the lookalike check |
| `/onchain/search/pools` | Unlisted tokens that share a name |
| `/trending_pools` and `/new_pools` | The live section on the home page |
| `/onchain/wallets/{address}/balances` (Analyst plan) | The wallet scan |
| `/onchain/wallets/{address}/pnl` (Analyst plan) | Profit and loss, shown only when CoinGecko reports it for Solana |
| `/coins/markets` | The 250 largest coins: names to spot copies in a wallet, and home page logos |
| `/simple/price` | Amounts in the visitor's currency |

"Data provided by CoinGecko" is on every page, and each figure names the CoinGecko data it came from.

## How Solana is used

MintClue reads Solana mainnet directly through `@solana/kit`, in [`src/lib/solana.ts`](src/lib/solana.ts). It is read-only: nothing to sign and no wallet to connect.

- **What was pasted:** `getAccountInfo` tells a token mint from a token account (resolved to its mint) and a wallet (sent to the wallet scan).
- **What the creator can still do:** mint and freeze authority come from the mint account itself. When Solana answers, its value wins over CoinGecko's.
- **Token-2022 extensions:** permanent delegate, transfer fee, transfer hook, default frozen state and non-transferable.
- **Whether the name and logo can change:** the Metaplex metadata account's `is_mutable` flag, or the Token-2022 metadata update authority.

A token whose mint account could not be read never gets "No red flags found"; it reads "Check incomplete".

## How it works

```mermaid
flowchart LR
  user(["Newcomer<br/>phone or desktop"]) -- "address, ticker or link" --> classify

  subgraph vercel["Vercel · Next.js App Router · ISR"]
    classify["Classify input<br/>src/lib/input"] --> resolve["Resolve to a mint<br/>src/lib/resolve.ts"]
    resolve --> report["Build the report<br/>src/lib/report.ts"]
    report --> rules["Deterministic rules<br/>src/lib/rules.ts"]
    rules --> page["/t/mint · /check · /w/address<br/>+ share image"]
    cache["getOrFetch<br/>LRU · in-flight dedupe · stale fallback<br/>30 s breaker after a 429"]
  end

  report -.-> cache
  cache --> cg["CoinGecko API<br/>listing · pools · holders · prices<br/>OHLCV · wallet balances"]
  cache --> rpc["Solana RPC via @solana/kit<br/>mint & freeze authority<br/>Token-2022 extensions"]
  page -. "optional" .-> redis[("Upstash Redis<br/>rate limit · votes · unmatched queries")]
```

- **Input:** `classifyInput` recognises Solana mints and wallets, tickers, CoinGecko / pump.fun / Jupiter / DexScreener links, transaction signatures and other-chain addresses. Anything it cannot place still gets an answer.
- **Data:** only the CoinGecko API (GeckoTerminal data through CoinGecko's `/onchain` endpoints) and Solana RPC. CoinGecko is attributed wherever its data appears.
- **Graceful degradation:** side sections (Bitcoin comparison, lookalike match, currency rates) are best effort, so a page never fails because of one of them. If CoinGecko is rate-limited, the report falls back to cached or RPC-only data and says the check is incomplete.
- **Caching:** classic ISR on result routes plus the in-memory `getOrFetch` cache. A load check of ~9,700 requests at 50 connections returned no 5xx and used 4 CoinGecko calls ([`docs/load-test.md`](docs/load-test.md)).
- **Redis is optional.** Without it, rate limiting, votes and the unmatched-query log are skipped, and nothing breaks.

## Quick start

Prerequisites: Node.js 24 (tested on 24.21), a CoinGecko API key (Demo works; the wallet scan needs Analyst) and a Solana mainnet RPC URL (e.g. the Helius free tier).

```sh
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3000
npm test                     # Vitest, replays recorded fixtures, never calls live APIs
```

| Variable | Required | Notes |
|---|---|---|
| `COINGECKO_API_KEY` | yes | Demo or Analyst key. Server-only. |
| `COINGECKO_PLAN` | no | `analyst` for the pro API; anything else uses demo. |
| `SOLANA_RPC_URL` | yes | Any mainnet RPC. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | no | Rate limit, helpful votes, unmatched-query log. `KV_REST_API_URL` / `KV_REST_API_TOKEN` from the Vercel Marketplace integration also work. |

Before every commit: `npm run lint && npm test && npm run build`. To re-record test fixtures (about 25 CoinGecko calls): `npx tsx scripts/capture-fixtures.ts`.

## Product rules

These hold in the code and in every line of UI copy:

- Never label a token "scam" or "fake"; state verifiable facts only.
- Verdicts come from deterministic rules, never from an LLM.
- Every number shows its source.
- No buy or sell call to action, no trade, swap or referral links, no wallet connection.
- "Listed on CoinGecko" never reads as "safe".
- Free tiers only: the whole stack runs on a $0 budget.

## Documentation

| | |
| --- | --- |
| [`PRODUCT.md`](PRODUCT.md) | Users, purpose, positioning and constraints |
| [`DESIGN.md`](DESIGN.md) | The Blueprint design system: tokens, components, motion |
| [Design spec](docs/superpowers/specs/2026-12-05-long-tail-token-check-design.md) | Rules, flows and every decided value |
| [Implementation plan](docs/superpowers/plans/2026-12-05-token-check.md) | The build, task by task |
| [Design research](docs/design-research-2026-12-07.md) | What real token-check products do, and where MintClue differs on purpose |
| [Load check](docs/load-test.md) | Production under 50 concurrent connections |

## Repository map

| Path | What |
|---|---|
| `src/lib/input/` | Classifies any pasted input |
| `src/lib/resolve.ts` | Turns a ticker, link or name into a mint or a list of choices |
| `src/lib/report.ts` | Builds the token report from CoinGecko and Solana RPC |
| `src/lib/rules.ts` | The deterministic verdict rules |
| `src/lib/summary.ts` | The finding sentence, built from facts |
| `src/lib/wallet.ts` | Wallet scan and spam / lookalike flags |
| `src/lib/whatif.ts` | The Bitcoin comparison |
| `src/lib/cache.ts`, `ratelimit.ts`, `redis.ts` | Cache, circuit breaker, optional Redis |
| `src/app/` | Home, `/check`, `/t/[mint]` (with share image), `/w/[address]`, API routes |
| `src/components/` | UI on the Blueprint design system (`sl-` classes) |
| `tests/` | Vitest suites and recorded CoinGecko / RPC fixtures |

---

<p align="center"><sub>Data provided by <a href="https://www.coingecko.com">CoinGecko</a> and Solana RPC. Not financial advice.</sub></p>
