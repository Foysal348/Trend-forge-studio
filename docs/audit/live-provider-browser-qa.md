# TrendForge Studio — Live provider and browser acceptance audit

Audit period: 2026-12-19 to 2026-12-20. Latest checked revision: `e9c0109`. The live provider fixes are present in revision `5a98f3e`. Other repository activity added the mascot, intro and demo-related work. This audit agent did not invoke commit or push.

## Executive verdict

**Local production and live provider acceptance: passed. Estimated overall production readiness: 9.5/10.** The external deployment environment remains unverified because no hosting project, VM or persistent-volume connection details were provided. The verified standalone production server used a protected local deployment and persistent isolated workspace storage. The application was not exposed publicly by this audit.

The user authorized paid Monid verification. Seven distinct providers were exercised. The retained-output recovery phase submitted no new paid runs, and the final regression repeated only the three affected low-cost paths. The original and retest receipts confirm **$0.16288 total test spend**.

## 1. Live provider results

| Provider | Actual endpoint | Evidence | Settled initial cost (USD) |
|---|---|---|---:|
| TikTok Shop / ScrapeCreators | `/tiktok-shop/search` | 17 live listings, HTTP 200 | 0.00188 |
| 1688 / MrScraper | `/1688/category` | 60 live listings, HTTP 200 | 0.00100 |
| Reddit / SFT | `/free/reddit/search` | 10 live discussions, HTTP 200 | 0.00000 |
| Amazon / DataForSEO | `/amazon/products` | 96 listings recovered from the same completed run, HTTP 200 | 0.00330 |
| MiniMax | `/v1/image_generation` | Retained JPEG recovered, private range 206, 283,663 bytes | 0.00350 |
| ElevenLabs | `/text-to-speech` | Retained MP3 recovered, private range 206, 697,198 bytes | 0.02320 |
| HeyGen | `/v1/video/heygen-video-1-t2v` | Live 5s 480p MP4, private range 206, 1,171,456 bytes | 0.10000 |
| **Initial total** | | **All seven provider outputs obtained** | **0.13288** |

### Live failure findings and corrections

- ElevenLabs and HeyGen previously used obsolete endpoints that returned 404 during live inspection. Their canonical current Monid catalog endpoints and live inspected schema shapes are now used.
- MiniMax requires the `image-01` model branch of a `oneOf` schema. The validator now handles `oneOf`, `anyOf` and `const`. The adapter requests one valid image and accepts actual JPEG or PNG signatures. ElevenLabs pricing is estimated per character for the selected Flash v2.5 model. HeyGen uses the supported 5-second 480p text-to-video path and estimates per-second pricing before dispatch.
- A successful Monid `/v1/run` may return a compact receipt without output. Amazon, image and voice initially showed provider completion but missing application output. The app now retrieves the retained output via `/v1/runs/{id}` without dispatching again. Amazon result-group arrays are normalized from `output[].items`, MiniMax array base64 is decoded, and ElevenLabs `audio.download_link` is handled through validated private media delivery.
- An authenticated `POST /api/creative/recover` route and UI action recover a user's own prior media run from the durable ledger. The recovery phase restored the original Amazon data and both media files. Wallet before and after recovery was unchanged at the application's rounded value of $0.7930.
- Recovered receipts resolve older unreconciled observations and do not duplicate estimate/settled totals. Current scan budget progress now reflects the current scan spend, while the receipt panel retains cumulative historical spend.
- The paid-confirmation modal now traps keyboard focus, closes with Escape, restores focus and displays the updated pack estimate. Background intensity was reduced on small screens while retaining animation.

### Fresh regression after corrections

| Provider | Fresh result | Settled cost (USD) |
|---|---|---:|
| Amazon | HTTP 200, completed, 109 new normalized listings, no recovery action needed | 0.00330 |
| MiniMax | HTTP 200, completed, ready JPEG, range 206 | 0.00350 |
| ElevenLabs | HTTP 200, completed, ready MP3, range 206 | 0.02320 |
| **Retest total** | **3/3 fresh-path regressions passed** | **0.03000** |

Monid initial wallet was $0.92584 and the app showed $0.7930 afterward. A later user wallet credit/top-up occurred before the final retest. Retest wallet immediately reported a $0.0068 gross decrease while the voice settlement was still propagating. A subsequent authenticated wallet read returned $10.70626, consistent with the retest total of $0.03000 after rounding the initial $10.7363 balance. Direct retained voice run lookup confirmed completed status and cost $0.0232. No new paid requests were made in the reconciliation phase.

**Combined test spend from provider receipts: $0.16288.**

## 2. Actual browser acceptance

The final browser run used an isolated headless Chrome profile against the current production standalone build, with the actual previously verified provider results replayed to avoid duplicate API charges. The latest revision includes the mascot and launch intro. The six workspace screens were individually inspected at each of the requested viewport widths.

| Check | Actual result |
|---|---|
| 390px mobile | All 6 screen widths passed, no document overflow |
| 820px tablet | All 6 screen widths passed, no document overflow |
| 1440px desktop | All 6 screen widths passed, no document overflow |
| JavaScript errors | 0 uncaught browser exceptions |
| Image loading | True, actual recovered JPEG rendered |
| Audio | Ready state 4, error null |
| Video | Ready state 4, error null |
| Confirmation modal | Initial focus Cancel, Shift+Tab Approve, Tab Cancel, Escape closed, focus restored to the originating Generate Full Creative Pack button |
| OpenUI Renderer | Decision metric and Save selected SKU action rendered, parser notice false |
| Real OpenUI Mutation | Watchlist snapshots increased from 1 to 2 on the existing SKU; Saved state confirmed |

The browser run made no paid provider request. The private media responses served user-scoped, provider-generated files.

## 3. Latest code verification

Checks repeated against `e9c0109` on 2026-12-20:

- `npx tsc --noEmit` — exit 0 after build completion. A concurrent earlier invocation raced Next.js generated dev types, so verification was rerun sequentially.
- `node --test src/lib/margin/engine.test.mjs` — 26/26 pass, 5 suites, 0 failures.
- `npx eslint src --format stylish` — exit 0, zero diagnostics.
- `npm run build` — exit 0, Next.js 16.5.1, 15/15 pages, 14 dynamic API routes.
- Production HTTP server authenticated tenant scopes, actual provider calls, media delivery and durable records verified on temporary port 3025. Each test server was stopped afterward.

## 4. External hosting condition

The remaining item is a real external production deployment and its acceptance test. The repository includes a persistent-filesystem design requiring a host with a durable writable mount. No configured external hosting target or access details were found. Standard stateless Vercel filesystem storage does not provide the required durable shared volume. An existing VPS/VM with a persistent disk, or a provisioned compatible storage backend, is needed to validate restart persistence, public HTTPS origin, deployment configuration and real hosted access.

The previous audit report documents required deployment environment variables. The current audit deliberately preserved the existing `.env` files, package manifest and lockfile. No commit or push was performed by this agent.

## 5. Local evidence paths

The isolated live-QA directory is `app/data/live-qa/run-1797696292164/` (ignored runtime data). It contains the live response summaries, retained media receipts, final browser acceptance JSON and screenshots `browser-390.png`, `browser-820.png`, `browser-1440.png`. Provider API keys and test login credentials are not included in this report. Raw provider media downloads were served through the private authenticated API rather than published publicly.
