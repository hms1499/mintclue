# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Global crypto newcomers who were sent a Solana token (on X, Telegram, Discord, or by a friend) or found one in their wallet they never bought. They do not know what a mint, pool or holder is. Their job: find out what the token really is, whether it is the real one, what its creator can still do, and how it did next to simply holding Bitcoin, before they trust it.

## Product Purpose

MintClue is a plain-language second opinion on any Solana token. Paste what you received and get a verdict (No red flags found, Caution or Warning) with the reasons and the numbers behind them. It also scans a wallet read-only and flags airdropped spam and lookalikes.

Success: real people use it during the test week (page views, "Was this helpful?" answers, logged unmatched queries); a judge can run it end to end from the README; someone new to crypto can use it without help. Built for the Long Tail: CoinGecko API Hackathon on Solana, Consumer Apps track (deadline 2026-12-15).

## Positioning

1. **No stake in the trade.** No trade, swap or referral link anywhere. MintClue gains nothing if you buy, which competitors with a Swap button next to their safety data cannot truthfully say.
2. **Context over alarm.** Deterministic rules differ for listed and unlisted tokens. Concentrated holders on a listed token are explained (usually team, treasury or exchange wallets), not flagged as danger.
3. **Lookalike check, shown not told.** When a token shares a name with a listed one, the two addresses sit one above the other with the differing characters marked. This is meant to be the product's most memorable element.
4. **No dead ends.** Any input gets a clear answer: tickers, pump.fun / Jupiter / DexScreener links, wallet addresses, transactions, other-chain addresses.

The finding comes as a sentence before the numbers, and the Bitcoin comparison gives newcomers a familiar yardstick; both are supporting choices, not the differentiator.

## Operating Context

Someone opens a link or a token address they were just sent, often on a phone, and pastes it in. Results live at shareable `/t/<mint>` URLs with an OG preview image for X, Telegram and Discord. Wallet results at `/w/<address>` are not indexed and are shared only by copy link.

## Capabilities and Constraints

- Token check, read-only wallet scan, shareable token results, "Was this helpful?" vote.
- Data: CoinGecko API (listing, pools, holders, price, OHLCV, wallet balances) and Solana RPC (mint/freeze authority, Token-2022 extensions).
- Solana only; other chains are recognised and explained.
- Never label anything "scam" or "fake"; state verifiable facts only.
- No buy or sell call to action; price moves are shown, never recommended.
- Every number traces to data and shows its source; verdicts come from deterministic rules, never from an LLM.
- Attribute CoinGecko wherever its data is shown.
- No wallet connection.
- "Listed on CoinGecko" must never read as "safe".
- $0 budget: free tiers only.

## Brand Commitments

Name: **MintClue**. UI copy in English, plain words, no jargon, short sentences.

## Evidence on Hand

Live CoinGecko and Solana data per token. Research: `docs/design-research-2026-12-07.md`, spec `docs/superpowers/specs/2026-12-05-long-tail-token-check-design.md`. No testimonials, user counts or press yet; do not invent any.

## Product Principles

1. Facts in context, never blind alarms; a false alarm costs trust as much as a missed one.
2. Say each fact once, with its number and its source.
3. Every input ends in an answer and a next step.
4. Nothing on the page nudges anyone to trade.
5. A newcomer understands the result without help.
