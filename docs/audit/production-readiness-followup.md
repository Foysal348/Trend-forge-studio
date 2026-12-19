# TrendForge Studio — Production readiness follow-up and second deep audit

Date: 2026-12-19. Starting revision: `9d07130`. The working tree changed to revision `fdafada` during the task through activity outside this audit agent. The agent did not invoke a Git commit or push command. The second-pass changes and this report remain in the working tree.

## Executive verdict

**Estimated production readiness: 8.5/10, up from 6.5/10 in the original audit.** This is an engineering assessment based on the checks below. The application is ready for a controlled deployment on a configured persistent filesystem and for a zero-spend demo. A 10/10 certification requires actual deployment and browser verification and paid-provider success evidence, which the current zero-spend constraint excludes. No paid Monid operation or external model request was performed during these tests.

All six product tabs remain available. The four marketplace data sources, three creative modalities, deterministic simulator, OpenUI renderer, watchlist, receipt export and animations remain in the code. Production access requires an authenticated workspace and durable data configuration. Local development retains an explicit local workspace.

## 1. Follow-up implementation and second-pass defects

| Area | Confirmed problem | Implemented improvement | Verification |
|---|---|---|---|
| Authentication and tenant isolation | Anonymous APIs used shared server credentials and shared workspace state. IP headers could be spoofed. | Signed, HttpOnly account sessions, protected API wrapper, CSRF origin checks, stable per-account filesystem scope, scoped OpenUI conversation identity and browser state. Added sign-in and sign-out controls. | HTTP 401 without auth, forged token 401, cross-origin mutation 403, two-account isolation and stable relogin. |
| Budget reservation | Previous rate guard recorded spend after a request and could underreserve parallel scans. Watchlist live refresh was outside the guard. | Durable UTC daily quota and rate transactions with full held spend, shared filesystem locking, per-account request limits and conservative uncertain-charge accounting. Scan reserves only planned uncached paid work. Cached reads can still succeed at the cap. Creative and Watchlist live refresh reserve before running. | Concurrent competing reservations tested, uncertain reservation accounted, low-cap scan blocked at zero spend. |
| Persistence | Process-local watchlist and run state could diverge or disappear on restart and read-only failures. | Scoped durable paths, atomic file replacement, exclusive cross-worker lock, transactional run records and watchlist writes. Production mutation failure is surfaced instead of silently claiming persistence. | Watchlist isolation/relogin and concurrent quota unit tests pass. Requires a real persistent mount in deployment. |
| Media delivery | Media URL DNS could change between lookup and connection, and public files/data URIs could expose or exceed payload sizes. | Pin the validated IP via HTTP(S) lookup callback, revalidate every redirect, restrict ports, cap downloads, persist validated media privately and serve with authenticated range requests. | Existing payload signature tests, private test media owner range 206 and other account 404. Real provider CDN unverified. |
| Receipt ledger | Process-local hash chain omitted some request paths and prior receipts could vanish from client storage. | Durable per-account chained journal, integrity verification, ID deduplication, authenticated ledger API and restoration on workspace load. | Two owner receipts and no cross-account receipts, tampering and duplicate ID unit assertions. |
| Provider discovery/schema | Hardcoded data catalog bypassed discover, and presence-only validation missed incompatible payload types. | Discover canonical allowlisted endpoint, inspect it, retain conservative explicit fallback, and validate required fields, primitive types, enum, nested properties, ranges, and array limits. Media inspection shares the validator. | Nested provider fixture unit test. No unvalidated alternative endpoint run. |
| Creative inputs | HeyGen `video_inputs` could not be constructed where provider schema required it. | Support configured avatar and voice IDs for schema-compatible video inputs, preserve image and voice choices and block unmet required fields. | Static/build and unconfirmed voice zero-spend HTTP. Live provider run still unverified. |
| Watchlist differential | A refresh could not recompute margin even when exact retail and supplier results were both returned. | Save optional validated margin assumptions with new watchlist records. Recompute deterministic contribution margin only when both exact current prices are observed. Legacy unknown prices/assumptions stay unknown. | Existing boundary and watchlist regression tests, new account isolation HTTP. Paid refresh not tested. |
| OpenUI interaction | Prior renderer was confined to fixed component output and JSON completion. | Added actual `Query` for watchlist reads and user-click `Mutation` to save the selected SKU, with status and refetch via `Action/@Run`. Strategist now accepts incremental NDJSON previews and a final validated response. Preview actions are inert until final validation. Legacy JSON and cloud chat modes remain. | Actual installed parser 0 errors and Renderer SSR shows metric and action button. Mocked upstream SSE yielded preview plus grounded final NDJSON. |
| Image usage | Nine Next.js native image lint warnings. | Converted existing image usage to sized `next/image` elements. Unoptimized rendering preserves authenticated media and direct remote image behavior without a server-side image-proxy fetch. | Final ESLint exit 0, no diagnostics. |
| Second audit — session revocation | A signed session could remain valid after password rotation or account deletion, and login read an unbounded body before checking its size. | Bind session signature to current account credential version, reject disabled accounts, retain stable account ID, and enforce byte-limited body reading on signin and protected APIs. | Unit test password rotation invalidates prior token, HTTP oversized signin 413. |
| Second audit — stale streaming preview | An aborted prior request could clear newer preview state. | Check its abort controller before clearing preview. | Static/type/build, mocked streaming HTTP. Browser interaction unverified. |
| Second audit — settled cost correctness | Duplicate polling receipts and unreconciled estimates were included in displayed settled totals. Failed media runs could declare zero charge after dispatch. | Shared settled total dedupes by provider/endpoint/run, excludes cached and unreconciled charges, and restricts media zero-charge claims to pre-dispatch failures. Unknown settlement remains visibly unreconciled. | Receipt aggregate test, final local $0 smoke. Real settlement evidence unverified. |

## 2. Final verification

| Gate | Result |
|---|---|
| `npx tsc --noEmit` | PASS, exit 0 |
| `node --test src/lib/margin/engine.test.mjs` | PASS, 22/22 tests, 5 suites, 0 failures |
| `npx eslint src --format stylish` | PASS, exit 0, zero errors and zero warnings |
| `npm run build` | PASS, exit 0, Next.js 16.5.1, 14/14 build pages, root dynamic and 13 API routes |
| OpenUI actual parser and Renderer SSR | PASS, zero errors, Query and Mutation parsed, saved-opportunity metric and Save button rendered |
| Authenticated production HTTP smoke | PASS, exact output below |
| `git diff --check` | PASS |
| Paid Monid test spend | **$0.00** |
| Browser QA at requested viewport widths | INCOMPLETE, isolated Chrome headless exited because its crash server could not launch. No CDP endpoint was produced. Prior in-app browser could not reach the isolated local server. |

The local production standalone test used a separate port 3025, ephemeral audit-only accounts and a separate temporary data root. It overrode both provider API keys, blocked `api.monid.ai`, and supplied a synthetic OpenUI Gateway response in-process rather than contacting Thesys. The local test media was a small fixture file. The server was shut down and the audit port no longer responded. Existing port 3000 was not stopped. The following is the final smoke output.

```text
GET / 200; protected unauthenticated routes 401
Signed sessions, oversized login 413, forged cookie 401, cross-origin 403
Margin: 200, zero tokens, $8.45 base profit
Monid scan: 200, budgetBlocked true, settled $0
Unconfirmed creative 200, BLOCKED, $0
Account-isolated watchlist and relogin verified
Ledger isolation and private media range 206 / other account 404
Mocked OpenUI gateway: preview events + validated final NDJSON (no external LLM request)
Final smoke passed; Monid network disabled.
Temporary audit server stop requested
```

## 3. Residual risk and conditions for 10/10 certification

- Real hosted persistence has not been provisioned or tested. The implemented durable store requires a persistent filesystem shared by every worker serving a workspace, with reliable exclusive file creation and atomic rename semantics. Stateless Vercel instances with separate ephemeral disks cannot satisfy this condition. A managed database/object-storage adapter would need provisioning and verification for that hosting model.
- A crashed process can leave a filesystem lock behind. The lock times out and fails closed. A persistent host operator must verify that no transaction is active before clearing a stale lock. This intentionally preserves spend/state integrity, with an availability tradeoff. Backups and recovery drills remain deployment tasks.
- The provider allowlist remains restricted to validated canonical source mappings. Dynamic discovery and field validation are implemented, but safe alternative provider adapters and comprehensive JSON Schema keywords such as `oneOf`, `$ref` and combinators remain outside the validated set. Provider-specific input mismatches safely block where detected. Confirm real provider schemas before expanding the whitelist.
- Live Monid success and reconciliation for the four sources and three creative modalities need an owner-authorized real-provider test. The exact HeyGen avatar/voice input must exist in the owner's provider account. Unknown cost is not declared settled. A timed-out or process-crashed transaction may conservatively occupy quota until evidence supports operator reconciliation.
- UI/browser tests require an operational browser transport. The 390/820/1440px viewport, keyboard/focus behavior, media playback, actual interactive Query/Mutation clicks, streaming fallback behavior and visual performance remain unverified in a real browser. Installed parser, SSR and mocked HTTP streaming evidence are present.
- Product matching remains heuristic. A definitive seller-confirmed product match and broader real catalog fixture coverage remain valuable before relying on sourcing decisions. Legacy watchlist entries without recorded stable supplier ID and margin assumptions cannot acquire those fields automatically.
- The ledger chain verifies sequence and content integrity within the retained stored journal. A malicious storage operator who rewrites every entry can also rebuild hashes. A signed external checkpoint or immutable backup is needed for independent stronger tamper-evidence claims.

## 4. Deployment configuration

The application does not require a new npm dependency. Use the existing production build and a Node host with a persistent volume. For protected production deployment, configure the following server-side values through the host secret/config manager. No existing `.env` file was changed.

| Variable | Purpose |
|---|---|
| `TRENDFORGE_ACCESS_SECRET` | Private high-entropy session signing secret of at least 16 characters. With no accounts map, also serves as owner passcode. |
| `TRENDFORGE_ACCOUNTS_JSON` | Optional JSON map of account names to individual high-entropy passcodes. Keep signing secret private when sharing demo-account passcodes. |
| `TRENDFORGE_DATA_DIR` | Path of a persistent, writable volume exclusive to this application. The quota, ledger, watchlists, cache, run records and private media files live here. |
| `TRENDFORGE_ORIGIN` | Public HTTPS origin, especially when running behind a reverse proxy. |
| `PUBLIC_DAILY_SPEND_CAP_USD` | Daily Monid spend allowance; default is 1.5 USD. Zero blocks positive reservations. |
| `TRENDFORGE_AVATAR_ID`, `TRENDFORGE_VOICE_ID` | Optional legitimate provider IDs for the schema-compatible HeyGen video path. |
| `TRENDFORGE_LOCAL_MODE=1` | Explicit local-only production preview mode, for a server bound to loopback. Never use this mode on a publicly exposed listener. |

Production requests fail closed when account authorization or durable quota storage is unavailable. Use a dedicated demo account if judges need access, and keep the owner's credentials private. Existing development data stays in the local workspace. Account data is scoped by stable account identity, and rotating a passcode invalidates its existing session while retaining its workspace.

## 5. Working tree integrity

No package or lockfile edits, no `.env` edits, and no paid Monid calls. The former baseline and intermediate revision already exist in Git. The audit agent did not run commit/push. The following tracked stat compares the full follow-up against the starting revision; new untracked receipt totals module and report are not included in standard `git diff --stat` output.

```text
 app/src/app/api/chat/route.ts                      |  35 ++++-
 app/src/app/api/creative/generate/route.ts         |  36 +-----
 app/src/app/api/frontend-token/route.ts            |  13 +-
 app/src/app/api/ledger/route.ts                    |   5 +
 app/src/app/api/margin/route.ts                    |  31 +----
 app/src/app/api/media/[name]/route.ts              |   8 ++
 app/src/app/api/monid/preflight/route.ts           |   5 +-
 app/src/app/api/monid/run/[id]/route.ts            |   5 +-
 app/src/app/api/monid/run/route.ts                 |  53 +++-----
 app/src/app/api/monid/wallet/route.ts              |   5 +-
 app/src/app/api/session/route.ts                   |  21 +++
 app/src/app/api/watchlist/[id]/refresh/route.ts    |  10 +-
 app/src/app/api/watchlist/route.ts                 |  16 ++-
 app/src/app/page.tsx                               |  10 +-
 app/src/components/AccessGate.tsx                  |   7 +
 app/src/components/TrendForgeWorkspace.tsx         |  36 +++---
 app/src/components/creative/CreativeCard.tsx       |   6 +-
 app/src/components/openui-wordmark.tsx             |   3 +-
 app/src/components/strategist/OpenUIStrategist.tsx |  32 ++++-
 app/src/components/telemetry/CostReceipt.tsx       |  10 +-
 app/src/components/watchlist/WatchlistPanel.tsx    |   6 +-
 app/src/lib/creative/generator.ts                  |  64 ++++++----
 app/src/lib/margin/engine.test.mjs                 |  58 +++------
 app/src/lib/margin/schema.ts                       |  25 ++++
 app/src/lib/models.tsx                             |  13 +-
 app/src/lib/monid/cache.ts                         | 108 ++--------------
 app/src/lib/monid/client.ts                        |   8 +-
 app/src/lib/monid/schema.mjs                       |  11 ++
 app/src/lib/openui-library.tsx                     |  17 ++-
 app/src/lib/openui.ts                              |   5 +-
 app/src/lib/security/api-access.ts                 |  46 +++++++
 app/src/lib/security/quota.mjs                     |  24 ++++
 app/src/lib/security/rate-limit.ts                 | 142 ---------------------
 app/src/lib/security/workspace.mjs                 |  87 +++++++++++++
 app/src/lib/watchlist/store.ts                     |  32 +----
 app/src/types/trendforge.ts                        |   2 +
 36 files changed, 500 insertions(+), 495 deletions(-)
```
