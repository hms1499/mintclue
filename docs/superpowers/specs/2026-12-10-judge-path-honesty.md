# Judge-path honesty

What is left of the pre-deadline recommendation. The judge walk, the 429 behaviour, and the trading-activity section are already in the app. This spec changes two sentences that still mislead a newcomer or a judge.

## Already shipped (do not rebuild)

- Search accepts `$TRUMP`, a pump.fun link, a mint, a wallet, and an Ethereum, Bitcoin or Tron address, and each ends in an answer (`src/app/check/page.tsx`).
- A token report puts the verdict and the finding before the stats (`src/components/TokenResult.tsx`). `No red flags found` is withheld unless identity, the reference pool, its size, and creator controls were all read (`src/lib/report.ts`).
- The share image calls `buildTokenReport` and prints the same verdict label and finding (`src/app/t/[mint]/opengraph-image.tsx`).
- CoinGecko 429 opens a 30-second circuit. `/check` says to retry. The home feed hides its live section instead of breaking the page. A token report keeps the sections whose calls succeeded.
- Trading activity (24-hour volume, sells, last trade) is on the report and is not a verdict input.
- The home FAQ says a completed check is not a promise the token is safe. The result page does not say what the check cannot see.

## P0 Wallet scan on a Demo key

`buildWalletReport` returns `{ unavailable: true }` when `COINGECKO_PLAN` is not `analyst`, and it does not call CoinGecko. The wallet page currently titles that case `Wallet scan is temporarily unavailable.`

That is the wrong fact. The scan is off for this data plan, not busy. Busy already has its own notice (`Busy. Try again in N seconds`).

- Title: `Wallet scan is not available on this data plan.`
- Body: `Paste a token address to check one token.`
- The return value stays `{ unavailable: true }`. No new request.

## P0 What “No red flags found” cannot see

Show one caveat on the token report only when the verdict level is `ok`. Caution, Warning and Check incomplete keep their own finding and do not get this line.

Exact sentence:

`These checks don't see who controls pool money that isn't locked, who bought in the first moments, or custom program code.`

Place it under the finding, in the existing caveat style. It is not a reason, it does not change the verdict, and it does not go on the share image (the card already says `Not financial advice`, and the sentence does not fit the card).

The home FAQ answer for what “No red flags found” covers uses this same sentence, then keeps the existing line about `Check incomplete`.

## Out of scope

- GT Score, locker programs, bundle detection, wallet connection, other chains.
- A new cache or a new CoinGecko call.
- A session with three newcomers. That stays a manual check for the human: they open one lookalike and one listed token, pick which address is the listed one, and restate the finding. Unmatched-query logs and helpful votes stay the follow-up signal.
