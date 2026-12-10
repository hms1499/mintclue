# Pool lock and name-change control

Two facts that RugCheck and Webacy flag, which MintClue doesn't check yet. Each answers a newcomer's question:

1. **Can the money in the pool be pulled out?** This is the share of liquidity in the reference pool that is locked or burned.
2. **Can the creator rename this token later?** This is whether the token's name and logo can still be changed.

Follow the [product rules](../../../PRODUCT.md) and the [Blueprint design system](../../../DESIGN.md). Both checks use data we already pay nothing for: CoinGecko pool data and Solana RPC. Neither may ever read as "safe". Both apply as rules only to unlisted tokens, in line with "context over alarm".

## Data checked on 2026-12-10

**Pool lock.** The `locked_liquidity_percentage` field is only returned by `/onchain/networks/solana/pools/{address}` and `/pools/multi/{addresses}`. It is missing from the `include=top_pools` response we already fetch and from the pool list endpoints. CoinGecko updates it daily. In a sample of 28 live pools (Analyst key):

| Pool type | Value |
|---|---|
| PumpSwap, after migration from pump.fun | 99.75–100 (LP burned at migration) |
| Raydium AMM (USELESS, VINE) | 98.4, 99.8 |
| Orca (STONK) | 0.0009 |
| Concentrated liquidity (Raydium CLMM, Meteora DLMM, Manifest), including TRUMP / USDC | `null` |
| pump.fun bonding curve | `null` |

`null` means "not reported for this pool type". It doesn't mean 0%.

**Name-change control.** There are two sources, and which one applies depends on the mint:

| Mint | Where the answer lives | Sample |
|---|---|---|
| Token-2022 with a `tokenMetadata` extension (all new pump.fun tokens, PYUSD) | `extensions[tokenMetadata].state.updateAuthority` in the jsonParsed `getAccountInfo` that `readAccount` already makes. `null` means nobody can change it. | PUMP and J653…pump: `null`. PYUSD: an authority. |
| Classic SPL, or Token-2022 without that extension | The Metaplex metadata account at PDA `["metadata", metaqbxx…, mint]`, field `isMutable` | TRUMP: false. USDC and WBTC: true. |

Listed tokens are often mutable (USDC, WBTC), so this rule would be pure noise for them.

## P0 Pool lock

- **Data.** Add `poolLock(address)` in `src/lib/coingecko.ts`. It calls `cgGet` on `${NET}/pools/${address}` with a 6 h TTL, because the value updates daily. It returns `num(a.locked_liquidity_percentage)`, clamped to 0–100, or `null`. Call it only for the reference pool (`report.pool`), in the second `Promise.all` of `buildTokenReport` and wrapped in `maybe()`. That keeps latency flat and adds one cached request per token.
- **Facts.** Add `lockedLiquidityPct: number | null` to `TokenFacts` and `sources.pool` (label `CoinGecko pool data`, path `${NET}/pools/{address}`).
- **Rule.** Add `unlocked_liquidity` in `evaluate()`. It runs only when all of the following hold: the token is unlisted, `launchComplete !== false`, `lockedLiquidityPct !== null`, the pool is at least 1 day old (`now - poolCreatedAt ≥ 86 400 000`), and `lockedLiquidityPct < UNLOCKED_LIQUIDITY_PCT` (= 50, exported next to `CONCENTRATED_TOP10_PCT`).
  - Severity is `caution`, never `warning`. We can't see who owns the unlocked LP, and the claim has to stay verifiable.
  - Text when the value is exactly 0: `None of the money in the main pool is locked, so it can be pulled out at any time`.
  - When it is above 0 but under 1: `Less than 1% of the money in the main pool is locked. The rest can be pulled out at any time`.
  - Otherwise, with the value floored so the lock is never overstated: `Only ${pct}% of the money in the main pool is locked. The rest can be pulled out at any time`.
  - Listed tokens: there is no row and no note.
- **UI.** Add a `Locked in pool` stat after `Pool size` in `TokenResult.tsx`, using the existing `Stat` and `sl-stat`. It shows the percentage with the source, or `Not reported for this pool type` when `null`. When the pool is under 1 day old, show `Checked daily, not yet for this pool`. Hide the stat during the launch phase. Add one caveat line: `Locked money can't be pulled from the pool. It doesn't stop holders from selling.` Without it, 100% would read as "safe".
- **Coverage.** When `poolLock` fails for an unlisted token, add `Pool lock status unavailable` to `coverageNote`. It doesn't gate `OK`, because unlisted tokens never reach `OK` (`not_listed` is always a caution).

**Acceptance.** Fixture tests cover the following cases:

| Case | Expected |
|---|---|
| PumpSwap pool at 100% | No reason |
| Unlisted pool at 0.0009% | "None of…" caution |
| Unlisted pool at 30% | "Only 30%…" caution |
| CLMM pool with `null` | No reason; stat reads "Not reported…" |
| Pool under 1 day old at 0% | No reason |
| Listed token at 0% | No reason |
| Bonding curve | No stat, no reason |
| `poolLock` throws | Report renders with the coverage note |

The page and the share image agree on the verdict.

[CoinGecko pool data (demo)](https://docs.coingecko.com/demo/reference/pool-address)

## P0 Name-change control

- **Data, Token-2022 path.** In `token2022From` (`src/lib/solana.ts`), add `metadataUpdatable: boolean | null`:
  - `true` when the `tokenMetadata` extension has a non-null `updateAuthority`
  - `false` when it is `null`
  - `null` when the extension is absent

  This costs no new request.
- **Data, Metaplex path.** Add `readMetadataMutable(mint): Promise<Cached<Tri>>` in `src/lib/solana.ts`. It derives the PDA with `getProgramDerivedAddress` (seeds `"metadata"`, the program id, the mint), then calls `getAccountInfo` with `encoding: 'base64'`, cached 24 h under `rpc:meta:${mint}` via `getOrFetch`.
  - Parse with Borsh: key (1), update authority (32), mint (32), then three length-prefixed strings (name, symbol, uri), seller fee (2), and creators (`Option<Vec<34-byte>>`). After those come `primary_sale_happened` (1) and `is_mutable` (1).
  - No account returns `'unknown'`.
  - A truncated buffer returns `'unknown'` and never throws past the cache.
- **Which path.** Call `readMetadataMutable` only when `token2022?.metadataUpdatable` is `undefined` or `null`, and only for unlisted tokens. Listed tokens get no rule, so they don't need the request. The call runs in the second `Promise.all`, wrapped in `maybe()`.
- **Facts.** Add `metadataMutable: Tri` and `sources.metadata` (label `Solana network`, path `getAccountInfo (token metadata)`).
- **Rule.** Add `mutable_metadata` for unlisted tokens with `metadataMutable === 'yes'`. Severity is `caution`. Text: `The creator can still change this token's name and logo`. Listed tokens get no row. The reason sorts after `same_name`, so the lookalike stays the headline.
- **Coverage.** When the Metaplex request fails for an unlisted token, add `Name-change check unavailable`. If the request succeeds and the account simply doesn't exist, the result stays `unknown` and no note is added: the check ran.

**Acceptance.** The following cases are covered:

- `token2022From` with a `tokenMetadata` authority, with a `null` authority, and without the extension
- The Metaplex parser on TRUMP (immutable) and USDC (mutable) account fixtures, with creators present and absent, plus a truncated buffer
- An unlisted mutable token shows the caution
- An unlisted pump.fun Token-2022 token with a `null` authority shows nothing
- A listed USDC shows nothing and makes no Metaplex request

Pre-2025 pump.fun tokens (classic SPL with Metaplex metadata) were checked on 2026-12-10. Fartcoin, GOAT and PNUT all share update authority `TSLvdd1p…eokM`, have no creators and have `isMutable = false`, so the rule stays silent for them. They also exercise the "creators absent" parser branch.

[Metaplex Token Metadata accounts](https://developers.metaplex.com/token-metadata) · [Token-2022 metadata extension](https://solana.com/docs/tokens/extensions/metadata)

## Fixtures and release

- Add these to `scripts/capture-fixtures.ts`:
  - `cg-pool-trump.json` (CLMM, `null`)
  - `cg-pool-pumpswap.json` (a graduated pump.fun pool, about 100)
  - `rpc-metadata-trump.json`
  - `rpc-metadata-usdc.json`

  Re-record only when the user asks. Until then, synthetic `TokenFacts` cover the rules tests.
- Update the fixture router in `tests/helpers/fixtures.ts` for `/pools/{address}` and for base64 `getAccountInfo` on the metadata PDA.
- Before committing, run `npm run lint && npm test && npm run build`. Smoke-test TRUMP, USDC, PUMP and one unlisted Raydium token on desktop and on a 390 px viewport.
- Before release, confirm on a Demo key that `locked_liquidity_percentage` is present. It was verified only with Analyst. If Demo omits it, the stat reads `Not reported…` and the rule stays silent, so nothing breaks.

## Out of scope

- Who holds the unlocked LP, and lock expiry dates (lockers): these need the Analyst-only `pool liquidity events` endpoint or locker-program parsing.
- Showing GT Score and organic volume: these are separate proposals.
