# MintClue

A plain-language second opinion on any Solana token. Paste what someone sent you (an address, a ticker, a pump.fun, Jupiter or DexScreener link) and get a verdict with the reasons and the numbers behind them. It also scans a wallet read-only and folds away airdropped spam.

**Live:** https://solana-second-look.vercel.app

Built for the Long Tail: CoinGecko API Hackathon on Solana, Consumer Apps track.

## Try it in one minute

| Paste this | What you should see |
|---|---|
| `$TRUMP` | Listed and unlisted tokens sharing the name. Open an unlisted one: "Looking for Official Trump?" lays its address under the listed token's, with the differing characters underlined. |
| `https://pump.fun/coin/31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump` | The token behind the link (the `ref` and wallet parts of a link are ignored), with its verdict, reasons and sources. |
| `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` (USDC) | A listed stablecoin: the issuer can still print and freeze it, explained as usual for stablecoins rather than raised as an alarm. |
| Any Solana wallet address | Tokens that need a look (copies of top coins, unsolicited spam) first, then holdings. Not indexed, no share image. |
| An Ethereum, Bitcoin or Tron address, or a transaction signature | A short explanation of what it is and what to paste instead. |

Every token result has a shareable `/t/<mint>` URL with a preview image for X, Telegram and Discord.

## What makes it different

- **No stake in the trade.** No swap button, referral link or wallet connection anywhere. MintClue gains nothing if you buy.
- **Context over alarm.** Rules differ for tokens listed on CoinGecko and unlisted ones: concentrated holders on a listed token are explained (usually team, treasury or exchange wallets), not flagged.
- **Lookalikes shown, not told.** Same ticker, different address: the two addresses one above the other, differences underlined.
- **No dead ends.** Every input ends in an answer and a next step.

## How the verdict is made

Verdicts come from deterministic rules in [`src/lib/rules.ts`](src/lib/rules.ts), never from an LLM. Each reason shows its number and its source. The page never says "scam" or "fake", and "listed" never means "safe".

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
| Reference pool under $10,000 | Warning | Caution |
| Reference pool $10,000 or more (size is self-reported) | Caution | not shown |
| Not listed on CoinGecko | Caution | — |
| Still in its launch phase (e.g. pump.fun bonding curve) | Caution | Caution |

Level: any warning → **Warning**; else any caution → **Caution**; else **No red flags found**. If a data source is missing or stale, a clean result is shown as "Check incomplete" instead.

Not checked yet: whether pool liquidity is locked or burned, and whether token metadata can still be changed.

## Data

- **CoinGecko API** (including GeckoTerminal `/onchain` endpoints): listing, pools, holders, prices, OHLCV, wallet balances. Attributed wherever shown.
- **Solana RPC** via `@solana/kit`: mint and freeze authority, Token-2022 extensions.
- In-memory cache with stale fallback, merged in-flight requests, and a 30-second circuit breaker after a 429. Load test: [`docs/load-test.md`](docs/load-test.md).

## Run it locally

Requires Node 24+.

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:3000
```

| Variable | Required | Notes |
|---|---|---|
| `COINGECKO_API_KEY` | yes | Demo or Analyst key |
| `COINGECKO_PLAN` | no | `analyst` for the pro API; anything else uses demo. The wallet scan needs Analyst. |
| `SOLANA_RPC_URL` | yes | Any mainnet RPC, e.g. Helius free tier |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | no | Rate limit, unmatched-query log, helpful votes. The app works without them. |

Checks: `npm run lint && npm test && npm run build`. Tests replay recorded fixtures and never call live APIs.

## Docs

- [`PRODUCT.md`](PRODUCT.md): users, positioning, constraints
- [`DESIGN.md`](DESIGN.md): design system
- [`docs/superpowers/specs/`](docs/superpowers/specs/): specs
