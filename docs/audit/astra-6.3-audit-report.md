# TrendForge Studio — Principal Engineering Audit

Audit date: 2026-12-19. Baseline commit: `808409f`. Scope: the checked-out Next.js application, Final Plan v2, hackathon rules and shared types. No commit or push was performed.

## 1. Executive verdict

**Production readiness: 6.5/10. Deployment verdict: PASS for a controlled local demo and production compilation. Public paid deployment is still conditional on account-level abuse prevention and persistent storage.**

The audited code had several decision-critical defects, including conflicting financial formulas, a split-scan budget overrun path, missing Amazon-to-supplier matches, a lost initial watchlist snapshot, and refreshes that could compare unrelated products. The fixes below address those paths. All mandatory static, unit, production-build and local HTTP smoke gates passed. The installed OpenUI parser and actual server-rendered Renderer also passed a generated-program test. Browser viewport and interactive fallback certification remain incomplete because the available browser transports could not connect.

Top three remaining risks:

1. **P0 public spending and tenancy.** Paid endpoints use server credentials and accept anonymous calls. Per-request caps limit individual operations. Authentication, per-user authorization, distributed wallet quotas and replay/idempotency controls remain necessary before unrestricted paid public access.
2. **P1 durable storage and settlement.** Local JSON and process-local fallbacks survive a filesystem failure in the running process. They cannot provide durable, multi-instance watchlists, ledger reconciliation or receipt-chain continuity after cold starts. The serverless media fallback is size-limited by the hosting response budget.
3. **P1 upstream success and UX verification.** Real paid Monid data/media provider success, HeyGen-specific generation inputs, OpenUI live gateway behavior and browser viewport/accessibility coverage still require environmental verification. The audit deliberately spent $0.00 and did not use active API credentials.

The six workspace screens, four data sources, image/voice/video modalities, watchlist diffs, zero-token simulator, OpenUI renderer, living canvases and receipt export remain present. No dependency or package-lock changes. The one domain contract addition is optional `WatchlistItem.wholesaleListingId`, allowing a stored supplier to be refreshed while preserving compatibility with older records.

## 2. Bugs found and fixed

Line numbers reference the final working tree under `app/src/`. Verification labels distinguish a regression assertion or HTTP test from compilation and code inspection. A static fix alone is not a live-provider certification.

| # | Severity | File:Line | Root cause / concrete failure path | Exact fix applied | Verified? |
|---:|---|---|---|---|---|
| 1 | P0 | `components/TrendForgeWorkspace.tsx:405`, `:428`, `:145` | The fast and Amazon requests each received the entire user cap, allowing concurrent reservations above one scan's budget. The merged result also carried only the fast-wave cap after allocation. | Split the cap 60/40 and restore the combined cap in the merged result. Server rounds per-source allocations downward to constrain aggregate rounding. | Static/build. Low-cap HTTP regression passed. |
| 2 | P0 | `lib/creative/generator.ts:995`, `components/TrendForgeWorkspace.tsx:742` | All selected media jobs received the full cap, and the client silently raised lower caps to $0.50. | Preserve the caller's cap and partition it proportionally across requested modalities, rounding down at six decimals. | Static/build. Unconfirmed multi-media unit regression passed. |
| 3 | P1 | `components/TrendForgeWorkspace.tsx:113`, `lib/matcher/identity-matcher.ts:275` | Amazon's independent wave contained no 1688 listings, so merging precomputed rows left valid Amazon items unmatched. Heat score also had a conflicting client blend. | Deduplicate combined listings and re-run the shared identity matcher and `computeHeatScore` using the full combined input. | Synthetic matcher regression for Amazon and TikTok against one supplier passed. Type/build passed. Full browser interaction unverified. |
| 4 | P1 | `components/margin/MarginSliders.tsx:173`, `lib/margin/engine.ts:133`, `lib/openui-library.tsx` | Client and server differed in return cost, ROI denominator, break-even, MOQ, rounding and scenario multipliers. The strategist showed the client-only downside assumptions. A slider could show one margin before the response and another afterward. | Delete duplicate preview formulas and import the deterministic server-safe engine for immediate client calculation. Correct downside labels to -15% price, +25% CPA, +2 percentage points returns. | Existing 7 engine boundary/golden tests passed. HTTP verifies base profit and both scenario prices. |
| 5 | P1 | `lib/matcher/identity-matcher.ts:242` | High lexical overlap could promote explicitly conflicting brands, models or capacities to MATCH_CONFIRMED. Possible matches were treated as comparable confirmed opportunities. | Reject explicit attribute conflicts, compare model identifiers case-insensitively, recognize decimal/small specifications and isolate possible matches in Needs Review. | Synthetic mismatched capacity and missing-price regression passed. |
| 6 | P1 | `components/TrendForgeWorkspace.tsx:653`, `app/api/watchlist/route.ts:44` | UI posted `snapshot` while API read `initialSnapshot`. Saved items could contain zero snapshots. Another SKU's margin or gross spread could be recorded as contribution margin. | Send the correct property, capture real receipt identifiers and only attach contribution margin when the active calculation belongs to the saved row. | HTTP 201 with exactly one retained initial snapshot. |
| 7 | P1 | `app/api/watchlist/[id]/refresh/route.ts:28`, `:121`, `types/trendforge.ts` | Refresh selected price and sales from the first search results, potentially from different listings, and reused previous wholesale, heat and margin as live values. | Use the shared Monid runner and normalized listing IDs. New saves include optional supplier ID. Refresh exact retail and known supplier IDs within one partitioned cap. Unobserved margin and heat become unknown sentinels for delta calculation. | Exact-ID logic inspected and compiled. Unknown-heat regression passed. Actual provider refresh unverified. |
| 8 | P1 | `lib/watchlist/store.ts:16`, `:208` | Concurrent read-modify-write operations could overwrite each other. Directory creation or write on a read-only host could fail the API. | Serialize mutations and retain process-local state on file failures. Existing atomic rename remains. | Static/build and watchlist create HTTP. Concurrent writes and actual EROFS environment remain unverified. |
| 9 | P1 | `lib/watchlist/store.ts:55` | A heat value of zero, used for unavailable heat, was considered comparable with a prior nonzero score. | Require observed nonzero heat on both snapshots, while allowing observed price and margin metrics independently. | Unit regression passed. |
| 10 | P1 | `app/api/monid/run/[id]/route.ts:24`, `lib/monid/cache.ts:230` | An unknown run ID could be sent to upstream polling with caller-provided metadata. The persisted lookup could also return inherited object properties. | Require a local run record before public polling, check own properties, use a null-prototype run store and preserve provider/endpoint matching in pollRun. | HTTP unrecognized run returns 404. Type/build passed. |
| 11 | P1 | `app/api/monid/run/route.ts:149`, `:205`, `:271`, `:393`; `lib/monid/client.ts:1342` | Invalid cap fell back to a positive default, malformed estimates could look free, allocations could round up, and inspected required fields were not enforced before `/run`. | Reject invalid cap; floor allocation; use conservative paid baseline estimate; pass inspected required fields and block locally when missing. | HTTP negative cap 400 and $0.0001 cap blocked with 0 settled spend. Required-field path statically inspected. |
| 12 | P1 | `lib/safe-url.mjs:2`, `:15`, `:22`; `lib/monid/client.ts:751`; `app/api/chat/route.ts` | Link sanitizers disagreed on embedded credentials and sensitive fragments. Raw provider payloads and error/log fields could propagate echoed authorization data. | Share strict HTTP(S) link sanitization across evidence, source, arbitrage, watchlist and OpenUI. Redact known server secrets and bearer strings, strip credential/header fields from provider results, and replace several raw upstream exception/log messages with bounded messages. | URL/redaction and nested payload unit regressions passed. Type/build passed. |
| 13 | P1 | `lib/creative/generator.ts:650`, `components/creative/CreativeCard.tsx` | The frontend passed `confirmedPaid: false` for image generation while the server blocked that flag, making the image-only flow fail. Voice/video omitted confirmations could also reach credential-dependent error paths first. | Every paid modality uses the confirmation dialog. Enforce explicit true server-side before key lookup, discovery or network calls. Brief-only stays available. | Unit tests verify three blocked receipts and zero fetch calls. HTTP unconfirmed voice blocked at zero cost. |
| 14 | P1 | `lib/creative/generator.ts:420`, `:446`, `:497`, `:505` | Provider error pages, mislabeled payloads, unbounded downloads and arbitrary URLs could be written into public media. Read-only public directories caused persistence failure. | Restrict raster/audio/video MIME and signature families, cap bytes at 24 MiB, inspect every redirect and DNS result for public addresses, sanitize remote links, and return a validated media data URI if disk persistence is unavailable. | Fake media and type mismatch tests passed. Disk/CDN and SSRF residual limitations listed below. |
| 15 | P1 | `lib/creative/generator.ts:723`, `:753` | Discovery could choose an unrelated provider, failed inspection could proceed, and required media fields could be missing when the run was billed. | Require intended provider, successful inspection and presence of declared required fields; unwrap nested inspection data; reject noncompleted terminal media statuses. | Static/build, no paid provider test. |
| 16 | P1 | `app/api/chat/route.ts:254`, `components/strategist/OpenUIStrategist.tsx:209` | JSON strategist used a different component catalog from the custom renderer. Truncated or ungrounded output could replace a valid screen. | In JSON mode prompt the actual four custom signatures, reject client system messages, surface output truncation, prevent ungrounded/incomplete answers from replacing the active screen. Abort prior strategist requests on unmount. | Actual installed parser and Renderer SSR verified generated code. Upstream model reply and interactive fallback unverified. |
| 17 | P1 | `lib/openui-server/grounding.ts:114` | Numeric validator normalized signs and accepted small or structural monetary/percent claims, and skipped validation when context was empty. | Keep signed values, limit structural-number exemptions to nonfinancial values, check without source context and compare negative values using relative absolute tolerance. | Inverted sign, invented $5, invented 100%, and valid negative profit regression passed. |
| 18 | P2 | `lib/openui-server/sanitizer.ts:118` | Unfenced valid line-oriented OpenUI followed by conversational tail could leave parser-invalid trailing text. | Remove trailing postamble after a complete final assignment while retaining prior normalization and cap. | Unit regression passed, generated OpenUI parser test passed. |
| 19 | P2 | `lib/monid/normalizers.ts:73` | Grouped decimal compact counts could lose fractional part and negative count strings became positive. | Parse signed grouped decimal values and reject negative counts. | Grouped-decimal, negative and K-suffix tests passed. Pack-size zoom and pack tests passed. |
| 20 | P1 | `components/TrendForgeWorkspace.tsx:205`, `:318`, `:449`, `:508`, `:688`, `:753` | Initial storage persistence could race hydration, prior scan/creative receipts could disappear on replacement, and a slow generation could overwrite another SKU's pack. | Gate writes on completed hydration, append and deduplicate receipts by ID, route request results to the active creative revision, prevent media from different SKUs being merged into one pack, and capture Watchlist refresh receipts. | Static/build. Browser storage/race verification incomplete. |
| 21 | P2 | `lib/monid/cache.ts` (`writeFileAtomic`), `app/api/monid/preflight/route.ts:36` | Rename failure fell back to overwriting the destination directly, weakening atomicity. Prototype names could pass `in` checks during preflight source lookup. | Keep the atomic rename strategy and let existing memory fallback handle failure, use own-property checks in preflight. | Static/build and HTTP budget route passed. |
| 22 | P2 | `components/margin/MarginSliders.tsx`, `components/radar/HeatScore.tsx`, `components/radar/RunProgress.tsx`, `components/radar/LiveOrchestrationGraph.tsx`, `components/ui/AnimatedNumber.tsx`, `components/strategist/OpenUIStrategist.tsx` | Render-time ref writes, state updates directly in effects, unstable retry state and stale async callbacks caused 12 baseline lint errors and could yield inconsistent rendering. | Derive margin output from input, move refs to effects, update timers/animation with cleanup, abort stale margin/strategist work, use state for retry action, remount strategist on scan/SKU identity. | ESLint before: 12 errors, 9 warnings. Final: 0 errors, 9 image warnings. |

## 3. Unfixed, product decisions and verification gaps

### Security and deployment

- **P0** `app/api/monid/run/route.ts`, `app/api/creative/generate/route.ts`, `app/api/chat/route.ts`, `app/api/watchlist/route.ts`: no shared authentication/tenant ownership or distributed quota. A public caller can send repeated individually valid requests. Implement an owner-approved public-demo access and spending policy with persistent quotas and authenticated ownership. This audit does not claim the application is secure for anonymous paid traffic.
- **P1** `lib/watchlist/store.ts:208`, `lib/monid/cache.ts`: memory fallback is per-instance and temporary. Add shared durable storage for watchlists, media, jobs, and receipt ledger before relying on multi-instance serverless production. Validate `EROFS` in the actual hosting environment.
- **P1** `lib/creative/generator.ts:446`: DNS lookup and redirect checks reduce SSRF exposure. DNS resolution and the HTTP connection remain separate, leaving a DNS-rebinding window. Production media retrieval needs an egress policy or an HTTP client pinned to validated destinations. The data-URI fallback allows only validated media MIME and signatures, but large responses may exceed serverless limits. Local generated assets need persistent serving from a storage service in deployment.
- **P1** `lib/monid/client.ts` receipt hash chain originates in process memory. Some cached/blocked/media receipts use separate receipt paths. A durable, append-only server-side ledger with stable ordering and independent verification is needed for end-to-end tamper-evident audit claims. Unreconciled charge representation and wallet totals require actual settlement evidence.
- Provider-specific error/status mapping, nested price parsing, scalar query parameters and polling backoff were inspected in `lib/monid/client.ts`. Existing guards remain in place. No live unpaid provider replay was used to certify every settlement/error status, and required-field presence alone is not full upstream JSON Schema validation.

### Product and hackathon fit

- **P1** `app/api/monid/run/route.ts`: data endpoints are fixed allowlisted selections. `discoverEndpoints()` exists but scan orchestration still relies on hardcoded providers. Dynamic discovery/failover requires a curated endpoint policy and validated response mappings.
- **P1** `lib/creative/generator.ts` `buildMediaInputPayload`: specific HeyGen avatar/video_inputs and some voice selection requirements depend on the inspected provider schema. The new missing-field guard safely blocks requests where required inputs cannot be formed. A legitimate live generation with owner-approved avatar/voice inputs and durable media is still needed. All three modality controls remain available.
- **P1** `components/strategist/OpenUIStrategist.tsx` and `components/margin/MarginSliders.tsx`: generating the four custom component types is now aligned with its parser, and the margin component uses shared deterministic math. A real OpenUI Query/Mutation-driven interactive screen and incremental generative streaming in the primary workflow remain Final Plan gaps. Labels now describe the implemented deterministic calculation honestly.
- **P1** Watchlist legacy entries without a stable supplier ID can refresh exact retail data only. Margin/heat remain unknown unless freshly recomputed with stored assumptions and current evidence. Existing unknown supplier and legacy data are preserved and need explicit revalidation.
- **P2** Provider body data can still be semantically misleading, including false similarity, differing sales windows or inferred pack counts. The matcher and validator are heuristic guards, not definitive product identity or fact verification. Human SKU confirmation and representative fixture coverage would improve decision quality.
- **P2** Browser QA is unverified at 390px, 820px and 1440px. Headless browser control timed out and the in-app browser reported `ERR_CONNECTION_REFUSED` for the isolated local server. No claim is made about overflow, keyboard traversal, Escape behavior, mobile polish or interactive last-valid-screen recovery. Actual Renderer server markup and parser output were checked separately.
- **P2** Nine `next/no-img-element` warnings remain for existing image elements. Change image loading after validating remote/CDN sources and rendering behavior. The audit avoids broad image loader or visual redesign churn.
- The hackathon Final Plan still requires real provider demo evidence, a polished recording, public entry and social post. Submission activities were outside the audit and were not performed.

## 4. Verification proof

Final verification used the modified source. Neither real paid Monid calls nor paid LLM calls were allowed. The temporary production standalone server ran on `127.0.0.1:3025` with blank key overrides and an upstream fetch guard rejecting both Monid and Thesys hosts. The existing port 3000 was not stopped or used for mutation checks. The standalone test's data directory is isolated under ignored build output. The server was stopped after testing.

| Gate | Result | Evidence |
|---|---|---|
| `npx tsc --noEmit` | PASS, exit 0 | No diagnostics |
| `node --test "src/lib/margin/engine.test.mjs"` | PASS, exit 0 | 19 tests, 4 suites, 19 pass, 0 fail, 0 skipped |
| `npm run build` | PASS, exit 0 | Next.js 16.5.1, compiled successfully, TypeScript complete, 12/12 static pages, 10 dynamic API routes |
| `npx eslint src --format stylish` | PASS, exit 0 | 0 errors, 9 existing image warnings |
| OpenUI parser and SSR | PASS, exit 0 | Compiled actual `openui-library.tsx`, loaded installed package parser, generated decision screen containing apostrophe, brackets, quotation marks. Root present, zero parser errors. Actual Renderer SSR HTML included `Base Contribution Margin`. |
| `git diff --check` | PASS | No whitespace errors |
| Browser responsive and keyboard | INCOMPLETE | Headless timeout; in-app browser connection refused. |

### Actual final local HTTP smoke output

```text
GET / => 200
POST /api/margin => 200, llmTokensUsed=0, base profit=8.45, upside price=38.50, downside price=29.75
POST /api/monid/run => 200, budgetBlocked=true, totalActualCostUsd=0
POST /api/creative/generate => 200, status=BLOCKED, spend=0
Additional checks: negative budget=400, unknown run=404, Watchlist initial snapshot=201/1 snapshot
Upstream network disabled; no paid Monid or model requests permitted.
Temporary audit server stop requested
```

**Actual test spend: $0.00.** The production HTTP smoke verifies blocked and deterministic application behavior in a network-disabled environment. It does not demonstrate an authenticated successful provider request.

### Regression tests added

The seven additional scenarios in `lib/margin/engine.test.mjs` cover credential-safe URL and nested payload sanitization, cross-wave matching and explicit conflicts, compact counts/pack parsing, signed/empty-context numeric grounding and postamble handling, media MIME/signature rejection, zero-network unconfirmed media gating, and unknown watchlist heat.

### Repository integrity

All six workspace tabs remain present. No `.env`, `app/.env.local`, `package.json` or lockfile edits. The audit did not read or print key values. No commit or push. The stat below shows tracked changes, while the new `app/src/lib/safe-url.mjs` and this report are untracked and will be included in the owner's eventual commit if approved.

## 5. git diff --stat

```text
 app/src/app/api/chat/route.ts                      |  18 +-
 app/src/app/api/frontend-token/route.ts            |   2 +-
 app/src/app/api/monid/preflight/route.ts           |   8 +-
 app/src/app/api/monid/run/[id]/route.ts            |   6 +-
 app/src/app/api/monid/run/route.ts                 |  12 +-
 app/src/app/api/monid/wallet/route.ts              |   4 +-
 app/src/app/api/watchlist/[id]/refresh/route.ts    | 372 +++------------------
 app/src/app/api/watchlist/route.ts                 |   7 +-
 app/src/components/TrendForgeWorkspace.tsx         | 139 ++++----
 app/src/components/arbitrage/ArbitrageTable.tsx    |  13 +-
 app/src/components/creative/CreativeCard.tsx       |  22 +-
 app/src/components/margin/MarginSliders.tsx        | 224 ++-----------
 app/src/components/radar/HeatScore.tsx             |   9 +-
 .../components/radar/LiveOrchestrationGraph.tsx    |   6 +-
 app/src/components/radar/RunProgress.tsx           |   4 +-
 app/src/components/radar/SourceCard.tsx            |  13 +-
 app/src/components/strategist/OpenUIStrategist.tsx |  28 +-
 app/src/components/telemetry/EvidencePanel.tsx     |  24 +-
 app/src/components/ui/AnimatedNumber.tsx           |  10 +-
 app/src/components/watchlist/WatchlistPanel.tsx    |  17 +-
 app/src/lib/creative/generator.ts                  | 191 ++++++-----
 app/src/lib/margin/engine.test.mjs                 |  63 ++++
 app/src/lib/matcher/identity-matcher.ts            |  12 +-
 app/src/lib/monid/cache.ts                         |  12 +-
 app/src/lib/monid/client.ts                        |  55 ++-
 app/src/lib/monid/normalizers.ts                   |   6 +-
 app/src/lib/openui-library.tsx                     |  14 +-
 app/src/lib/openui-server/grounding.ts             |  28 +-
 app/src/lib/openui-server/sanitizer.ts             |   7 +
 app/src/lib/watchlist/store.ts                     |  30 +-
 app/src/types/trendforge.ts                        |   1 +
 31 files changed, 480 insertions(+), 877 deletions(-)
```

