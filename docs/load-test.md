# Load check (2026-12-07)

Production: https://solana-second-look.vercel.app (Vercel Hobby, CoinGecko Analyst key).
Tool: `npx autocannon -c 50 -d 30 <url>` from one machine (one IP).

| Path | Requests | Avg req/s | p50 | p99 | 2xx | 3xx | 5xx | Errors |
|---|---|---|---|---|---|---|---|---|
| `/check?q=trump` | 4,745 | 158 | 295 ms | 1,452 ms | 4,745 | 0 | 0 | 0 |
| `/check?q=6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN` | 4,949 | 165 | 294 ms | 488 ms | 4,935 | 14 | 0 | 0 |

CoinGecko calls used, read from `GET /key` (`current_total_monthly_calls`): 75 before, 79 after — 4 calls for about 9,700 requests.

## What this shows

- **No 5xx under load.** Pass bar met.
- **The per-IP rate limit holds.** After 20 requests in a minute, one IP gets "Busy — try again in N seconds" (a 200 page) and no CoinGecko call is made. That is why almost all requests above were served without touching the quota. The 14 redirects in the second run are the requests that got through before the limit started.
- **In-instance cache and in-flight dedupe** cover what does get through: repeated queries for the same name or address cost one upstream call per instance and TTL.

## What it does not show

All traffic came from one IP, so it measures the rate-limit path, not many real users each asking something new. Load from many IPs would reach CoinGecko through the cache; the Analyst key allows 500 calls per minute, and a 429 trips the 30-second circuit breaker, which serves stale data or "Busy" pages instead of errors (covered by the unit tests `429_trips_circuit`, `throws_busy_when_no_stale`, `report_degrades_to_rpc_only`).
