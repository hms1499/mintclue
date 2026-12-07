# Design research: how real token-check products are built (2026-12-07)

Goal: make Second Look read as a real product, not a generated page, while keeping its job: a plain-language second opinion for newcomers.

## What was looked at

Same token everywhere (OFFICIAL TRUMP, `6p6x…GiPN`), desktop 1440px, 7 Dec 2026:

| Product | Who it's for | What the token page leads with |
|---|---|---|
| RugCheck | risk checkers | Token logo + name, price top right, a 0–100 score dial ("58 DANGER" for TRUMP), risk chips with exact numbers ("Single holder ownership 69.61%"), a key-value table (supply, creator, holders 1,983,310, market cap, LP locked). Sections as tabs: Overview, Markets, Insiders, Holders, Lockers & LP, Trade. A visible "Scanning…" state while loading. |
| Jupiter | traders | Price chart first. A compact "Token Safety: Verified, 6/7" block of label/value pills (Top 10 H. 80.3%, Mint Auth No, Freeze Auth No). A segmented holder bar (Top 10 / 11–30 / 31–50 / rest). A tokenomics breakdown that *explains* the concentration (creators & CIC Digital 36% + 18% + 18%). |
| Birdeye | traders | Chart, trades table; safety signals as an icon grid (Top 10 H. 18.79%, Dev H. 0%, Snipers <0.1%) and a "Security (1)" tab. |
| GeckoTerminal (our data source) | traders | Chart, banner image, logo, description, social links, GT score 87, audits ticks, age "1 year". |
| Arkham (earlier) | analysts | Entity header + a written summary paragraph, label chips, key-number strip, tabbed panels. |

## Patterns every real product shares

1. **The token's own face.** Logo image, verified tick, website and X links, one-line description. Nobody shows a letter in a circle.
2. **Price with its move** in the header (24h change), plus a timestamp or live tick.
3. **Exact numbers inside the warnings.** "Single holder ownership 69.61%", not "a few wallets hold most of it".
4. **Ways to verify elsewhere.** Address copy, links to the explorer and to the data source.
5. **Holder distribution as a real chart** (segmented bar or bubble map), with the holder count.
6. **Visible loading per section** ("Scanning…", skeletons), so the page feels live, not static.
7. **Depth behind a tab or a click**: the summary is short, details are one step away.

## Where Second Look is different on purpose (keep these)

- **Context over alarm.** RugCheck rates TRUMP "58 DANGER" for holder concentration that is a disclosed team allocation; Jupiter explains the same 80% with a tokenomics breakdown. Our rules already say "large holders may be team or treasury wallets" for listed tokens. This is the product's point — show it more, don't hide it in "Good to know".
- **A sentence before numbers.** Trader tools lead with a chart; newcomers need the finding first. Keep the summary paragraph as the hero.
- **No trade button, no green/red prices.** Every competitor has "Trade"/"Swap" next to the safety data. Not having one is a trust signal for our audience.

## What makes the current Second Look look generated

Self-critique of the live pages (desktop and 360px):

1. **Placeholder identity.** A letter in a circle for the logo on every page; no image, no links, no description, though CoinGecko Token Info already returns `image_url`, `websites`, `twitter_handle`, `description`, `categories`.
2. **The same fact three times.** Pool size appears in the summary, the stat strip and the "Can you sell it" panel; "trading for" in the stat strip and in "Good to know".
3. **Filler copy.** "Nothing more to add about this token.", "None of our checks found a problem." — text that exists to fill a box.
4. **Flat hierarchy.** Five near-identical panels in an even grid (the SaaS card kit). The one thing that matters most (the verdict and why) has the same weight as "Good to know".
5. **Default stat strip.** Big number, small label, a "From CoinGecko" caption under every cell: the stock treatment, and the caption is noise.
6. **Vague reasons.** "It may be hard to sell" without the dollar figure; "New, and a few wallets hold most of it" without the percent.
7. **Em-dash pattern everywhere.** "Listed means CoinGecko tracks it — not that it is safe", "Busy — try again", "Market data loading — retry": the 'WORD — fragment' template tell.
8. **No proof of life.** No last-updated time in the header, no link out to check our work.

## Best practices for Second Look (prioritised)

**P0 — makes it read as real (data already fetched, no extra API calls)**

1. Real token identity in the case header: `image_url` as the logo (letter only as fallback), website / X links, the first sentence of `description`, CoinGecko categories as chips.
2. Exact numbers in reasons: "Its pools hold $1,372, so it may be hard to sell", "10 wallets hold 95% of it". The rules engine already has the facts; pass them into the text.
3. Say each fact once. Stat strip = the numbers; panels = what they mean and the evidence; summary = the finding. Remove pool size from the summary and the duplicate age line.
4. Delete filler: hide a panel that has nothing to say instead of writing "Nothing more to add".
5. Verify links on every result: "View on Solscan", "View on CoinGecko" (or GeckoTerminal for unlisted). Plain text links in the case header.
6. Header freshness: price with its 24h change (neutral colour) and "Updated 12:03 UTC" next to it.

**P1 — the differentiators, made visible**

7. **Lookalike check, shown not told.** When a token shares a name with a listed one, put the two addresses one above the other with the differing characters marked: "You pasted 6p6x…GiPM / Official 6p6x…GiPN". This is the address-poisoning case (4.5M Solana wallets hit, per the spec) and no competitor shows it this way. Make it the page's memorable element.
8. **Why this isn't a warning.** For listed tokens with concentrated holders, a short explanation block in the holder panel ("For listed tokens these are usually team, treasury or exchange wallets") right next to the number, instead of a "Good to know" afterthought.
9. **Holder distribution bar with all four segments** (top 10 / 11–20 / 21–40 / rest) and the holder count (694,148), from `holders.distribution_percentage` and `holders.count`.
10. **A real chart in the Bitcoin panel**: two normalised lines (token vs Bitcoin) from the 31 daily candles we already fetch, instead of two bars.

**P2 — polish**

11. Hierarchy: case header and the "what the creator can do" evidence wide; small facts compact. Drop equal-sized boxes.
12. Stat strip: four figures, no caption under each; source once at the strip's end.
13. Copy pass: replace ' — ' joins with full stops or commas; keep sentences short.
14. Loading: keep server rendering, but stream the Bitcoin panel and show a skeleton for it (it is the slowest call).

## Data each item needs

| Item | Source | Already fetched? |
|---|---|---|
| Logo, links, description, categories | Token Info (`/tokens/{mint}/info`) | Yes, not normalised yet |
| 24h change | Token data `included` pool `price_change_percentage.h24` | Yes |
| Holder count, 11–20 / 21–40 / rest | Token Info `holders` | Yes |
| Price chart | Pool OHLCV day (31 candles) | Yes |
| Solscan / CoinGecko links | address, `coingecko_coin_id` | Yes |
| Lookalike address diff | the pasted mint + `sameNameAs.mint` | Yes |

None of these adds a CoinGecko call.
