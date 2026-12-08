# Token report reliability and mobile usability

Second Look should help a Solana newcomer confirm the mint they were sent, understand the strongest finding, and find a way to verify it. Ship the P0 corrections before adding trading activity. Follow the [product rules](../../../PRODUCT.md), the [Blueprint design system](../../../DESIGN.md), and the existing read-only flow. Use the existing CoinGecko and Solana RPC integrations within the free-tier budget.

## P0 Mobile token report

**Problem.** On production, the Trump Wars report widened a 390 px viewport to 489 px. The summary, stats, and outbound links extended past the right edge.

- Keep the report within the viewport. Long token names, tickers, full mints, and metadata URLs must wrap inside their section. Use short, descriptive text for verification links while preserving the full destination.
- Put the verdict, strongest finding, and relevant verification action ahead of secondary stats and the Bitcoin chart. For an address mismatch, the next action is to compare the full mints. For issuer powers, it is to see the relevant control and open the mint on Solscan.
- Keep the full mint available to read and copy. Keep verdict text and shape together and make the actions easy to tap.

**Acceptance.** At 320, 390, and 1440 px, check a long metadata URL, a long token name, a lookalike report, and a report with missing data. The document fits the viewport and report content remains readable and usable without horizontal scrolling. On mobile, the main finding and its action precede secondary cards in reading and keyboard order.

## P0 Pool age and home feed labels

**Problem.** The USDC report showed `Trading for 2 days` because it treated the oldest pool in the returned top-pool sample as the start of token trading. Home also describes tokens found in the new-pools response as newly launched tokens.

- On the report, label `pool_created_at` as the creation time or age of the displayed pool. Remove token-age claims derived from top pools, including the corresponding summary sentence. Where a rule uses pool age and holder concentration together, identify the pool as recent and describe holder concentration separately.
- On home, describe the feed as recent pools tracked by CoinGecko. Name the counted unit, such as distinct tokens in the returned new-pool sample. If a time span is shown, use the sample's timestamp range. Label same-name rows with pool creation times and trending counts with the number of sampled pools.

**Acceptance.** USDC and any established token with a recently created pool show the age of that pool. A fixture with two recent pools for the same mint counts one distinct token. A stale or empty response never produces a claim that new tokens launched in the last minute.

[CoinGecko new pools reference](https://docs.coingecko.com/demo/reference/latest-pools-network)

## P0 Consistent liquidity and transparent verdicts

**Problem.** `Pool size` uses the token-side reserve across all pools when available and the sum of reserves across returned top pools otherwise. The same cutoff is applied to both. A failure of only the market-data request can also produce the claim `Nothing trades this yet`.

- Use the first pool in CoinGecko's `top_pools` relationship that resolves to an included pool for the requested mint as the reference pool. Match by pool ID. Use the same pool for the displayed reserve, the liquidity rule, and pool-derived stats. Show its pair and provide a verification link.
- Use that pool's `reserve_in_usd` for the report's pool-size figure. If it is absent, show `Pool size unavailable` and skip the liquidity-threshold rule. A returned zero is a measured value. Start with the existing $10,000 rule cutoff and verify its expected outcomes against the existing launchpad and listed-token fixtures under the new metric. Describe low liquidity as a signal that a token may be hard to sell.
- Distinguish a completed check, a successful response with no matching data, and a temporary source failure. Apply these statuses to identity, market, issuer powers, and holder data. For market coverage, use `No pool found on CoinGecko` when the response establishes that no pool was found. For a failed lookup, use `Market data unavailable` and keep the on-chain facts available. For a holder-data gap, show that gap in the holder section.
- Prefer a successful Solana RPC read for mint and freeze authorities. Attribute any provider fallback to its actual source. Show checked time for the relevant data and mark cached data used after a fetch failure. Avoid stamping cached RPC results with the report assembly time.
- Keep established `Warning` and `Caution` findings visible with the relevant coverage or freshness note. Gate `OK` on completed identity, market, and applicable on-chain control checks with data within the configured freshness window. With incomplete coverage and no established `Warning` or `Caution`, show `Check incomplete`. Keep listing as an identity signal and describe `OK` in terms of the checks performed. Use the same coverage and findings in the page, metadata, and share image.

**Acceptance.** Test complete data with no triggered rules, valid empty data, one source failure, both CoinGecko requests failing, a stale cache hit, a missing or zero reserve, and a known warning alongside missing data. Page and share preview agree on the verdict. The liquidity rule and UI read the same pool reserve. A provider failure never causes the empty-market rule to fire.

[CoinGecko token data and reserves](https://docs.coingecko.com/demo/reference/token-data-contract-address) · [CoinGecko pool data](https://docs.coingecko.com/demo/reference/pool-address)

## P0 Discoverable address comparison

- Add a stable home example that opens a report with two verified, distinct Solana mints sharing an exact ticker. Keep the live same-name feed as discovery. Use the fixed example to demonstrate the comparison each time.
- Label the comparator in terms of the shared ticker and identify which mint CoinGecko lists. Keep both addresses and emphasize the meaningful difference. Say what the addresses show, including when the ends match, without inferring the issuer's intent.
- When there is no listed Solana counterpart to display, keep the input mint and its verification link prominent. Explain the coverage of the exact-ticker check where the feature is described.

**Acceptance.** The fixed example opens directly from home and renders both complete mints. A case with matching first and last four characters highlights the differing middle. Matching names with different tickers do not get the exact-ticker comparison label.

## P1 Trading activity in the reference pool

- Add a compact `Trading activity` section using the existing `include=top_pools` response. Show the pool pair, 24-hour USD volume, 24-hour sells when the direction is known for the token, and the time of the pool's last trade. Use the reference pool selected in P0. Keep existing cache and request budgets.
- Verify how CoinGecko defines the buy and sell sides before showing a sell count for the requested token. Where the token's side is ambiguous, show pool-level activity and omit the token-specific sell count. Distinguish a confirmed zero from a missing value. Label the last trade as pool activity and treat past trading as evidence of past activity.

**Acceptance.** Cover a traded pool, zero sells, a missing count or timestamp, and a pool where the requested token is the quote asset. The section adds no upstream request and does not change the verdict. The same pool is named in the reserve, activity, and price-history context.

[CoinGecko top-pool response fields](https://docs.coingecko.com/demo/reference/token-data-contract-address)

## Release verification

- Use fixture-backed tests for data contracts and verdicts. Include a listed stablecoin with a recent pool, a Token-2022 issuer power, a fresh launchpad token, a verified same-ticker pair, and the incomplete cases above. Run `npm run lint && npm test && npm run build` before each commit.
- Smoke-test home, token reports, share previews, and the existing wallet lookup on desktop and mobile. Verify the token report on Demo and Analyst configurations and the existing wallet availability message on Demo.
- Run an unassisted mobile walkthrough with a small group of crypto newcomers. Record whether they choose the correct mint, can explain the main finding in their own words, and can find a verification action. Use those observations alongside the existing helpful votes and unmatched-query counts to prioritize follow-up work.
