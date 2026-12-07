# Home page and result page redesign — design (2026-12-07)

Approved by the user on 2026-12-07 from the canvas mockup https://claude.ai/artifact/JpECu4D8CPb3ZAkL1GiwzU ("Home lẫn các thay đổi P0/P1 ở trang kết quả rồi code"). Research behind it: `docs/design-research-2026-12-07.md`. Look: Second Look Design System (https://claude.ai/artifact/D8xug9LB3Nx3BR5zLUxQtK). Parent spec: `2026-12-05-long-tail-token-check-design.md` (its copy rules, rules engine and anti-goals still hold).

## Why

The live result page reads as generated: placeholder identity, the same fact three times, filler panels, vague reasons. The home page is a bare search box. Real products (RugCheck, Jupiter, Birdeye, GeckoTerminal, Arkham) show the token's own face, exact numbers, ways to verify, and live context. Every field needed is already in the CoinGecko responses we fetch.

## Result page (P0 + P1)

1. **Identity:** token image (`image_url`, letter fallback), first sentence of `description`, links: website (first of `websites`), X (`twitter_handle`), View on Solscan, View on CoinGecko (listed: `coingecko.com/en/coins/<id>`) or GeckoTerminal (unlisted).
2. **Price with its 24h move** (top pool `price_change_percentage.h24`, neutral colour) and "Updated HH:MM UTC" in the case header.
3. **Reasons carry their number:** pool size in `hard_to_sell`, top-10 share in `young_concentrated` and `listed_concentrated`, coin rank in `same_name`.
4. **Each fact once:** stat strip = Pool size, Holders, Top 10 hold, Trading for (no per-cell captions, one source line). Summary = the finding only (no pool sentence). The "Can you sell it easily" panel goes (its number is in the strip, its meaning in the reason). "Good to know" shows only when there are notes.
5. **Address check (signature):** when the token shares a name with a listed coin whose Solana mint is known and differs, show both full addresses, matching start and end dimmed, the different middle underlined in warning colour, plus "Open the listed one". If the first 4 and last 4 characters match, the summary says the token copies them.
6. **Holder bar:** four segments (top 10 / next 10 / next 20 / everyone else, from `holders.distribution_percentage` top_10, 11_20, 21_40, rest), the holder count (`holders.count`), and for listed tokens with top 10 > 50% a "Why this isn't a warning" box.
7. **Chart against Bitcoin:** both lines rebased to 100 at the start, over the longest period the price history covers (≤ 30 days), solid ink for the token, dashed grey for Bitcoin, the "$100 would now be" sentence, "Past moves don't predict future ones."

## Home page

Structure from arkm.com's home, content from Second Look:

1. Top bar: brand, "How it works", "Questions", search with "/".
2. Hero (centred): "See what a token really is before you trust it", one line under it, three live numbers from CoinGecko with their time: new Solana tokens in the last N minutes, how many share the most-repeated name, how many of the trending tokens are not listed.
3. The search card with "Trending on Solana right now" (5 rows: name, symbol, Listed / Not listed, 24h move in neutral, pool size; each row opens its check).
4. "Same name, different token": the most-repeated name among new pools, its distinct addresses with launch time and pool size. Hidden when no name repeats.
5. "How a check works": four numbered steps (it is a sequence).
6. No wallet connection / No trading / No sign-up.
7. Questions (five, native `details`).
8. Footer: CoinGecko attribution, GitHub link.

**Offensive names:** live token names can be slurs. A name or symbol is shown only if it passes a blocklist filter; a row that fails is skipped, and the repeated-name section is hidden if its name fails. Counts are always shown.

**Cost:** the home page is ISR with `revalidate = 300` and makes two CoinGecko calls per refresh (trending pools, new pools), cached 300 s in the instance cache.

## Not in scope

Wallet page changes, a wallet nav link, token images for list rows on the home page (letters only), price charts with candles, any trade action.
