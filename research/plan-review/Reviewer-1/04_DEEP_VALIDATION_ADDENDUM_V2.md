# TrendForge Studio — Deep Validation Addendum (v2)
**Validation date:** 18 December 2026  
**Purpose:** Re-check the previous review's most consequential claims against newer/live primary-source evidence.  
**Scope warning:** The four project attachments (`final-plan.md`, `problems.md`, `monid-live-test.md`, `competitors.md`) remain unavailable. P1–P45 and project-run evidence therefore remain unverified.

## Executive validation result

The previous review's strategic recommendation still stands: TrendForge should be an evidence-backed seller decision workflow, with product identity and true landed cost ahead of creative generation.

However, this validation pass found an important correction: **the prior Monid endpoint shortlist and its exact prices should not be treated as verified live-registry facts.** Current Monid tool-directory pages for TikTok Shop and 1688 are indexed with “No endpoints here yet,” while older indexed content and earlier tool-page extracts show different catalog claims. The direct public registry API URL could not be fetched through the available web reader. This is a catalog-state conflict, not proof that the endpoints do not exist. The correct status for those exact endpoint IDs, prices, p50/p95, and health is **NOT VERIFIED — must call live `/public/v1/endpoints?q=...` or authenticated Discover/Inspect before implementation**.

The leaderboard page is now crawled, but the extracted public page does not expose a trustworthy complete set of current project vote counts. The API endpoint itself could not be opened. Exact votes remain **NOT VERIFIED**.

## 1. Corrections to the previous ZIP

| Previous statement | Validation result | Required correction |
|---|---|---|
| 1688 `/1688/category` exists at $0.001/token | Conflicting catalog evidence: current tool page search result says “No endpoints here yet”; older page/search material showed an endpoint and token price. Registry API could not be fetched. | Withdraw as a verified current endpoint/price. Treat as candidate only; require live registry + Inspect + Run. |
| TikTok Shop endpoints and prices are available | Current TikTok Shop directory page says “No endpoints here yet”; older directory extracts/tutorial references mention endpoints. | Do not promise TikTok Shop API access until live registry confirms an endpoint for the account and region. |
| Reddit/Amazon exact prices in the table | Not confirmed by a successful live registry response in this pass. Prices can change and billing unit may vary. | All exact endpoint prices are provisional/unverified until current registry output is captured. |
| Current leaderboard competitor votes | Leaderboard page is crawlable, but extracted data did not provide a complete, verifiable vote-count table; direct API unavailable. | Do not quote votes, ranks, or a competitor winner. |
| Monid status 99.995% uptime | The status page showed overall Image API uptime, not endpoint-specific health or latency. | Never substitute service-level uptime for endpoint health. |
| PRs #1979/#1991/#1973 fix the OpenUI bugs | They appeared in the current PR list, but open PR listing does not establish merge/release. | Treat as proposed fixes until merged and included in the exact installed package version. |

## 2. New OpenUI findings and their TrendForge impact

The current GitHub issue list surfaced several additional issues opened in December 2026:

| ID | Finding | TrendForge impact | Recommendation |
|---|---|---|---|
| OUI-1940 | Streaming parser counts redefined statement IDs multiple times. | Could duplicate/update the wrong UI statement during streaming, particularly with repeated dynamic panels. | Guard: use stable component keys; add streaming regression tests; avoid relying on model-generated repeated IDs. |
| OUI-1944 | At stream end, a truncated redefinition does not replace the completed definition as the batch parser does. | Final rendered state may differ between streaming and non-streaming output. | Guard: compare final streaming result against batch parse for key screens. |
| OUI-1945 | Streaming parser can terminate a statement before a `?` line indented with a no-break space, while batch parser continues it. | Locale/Unicode whitespace in model output can break generated UI. | Guard: normalize suspicious whitespace in model-produced source; add NBSP test fixture. |
| OUI-1939 | Intelligent UI `FormatDate` invents midnight for date-only values in time/datetime styles. | Watchlist dates or captured-at labels could imply a false time. | Build/guard: store date-only and timestamp fields separately; never render a date-only value as an exact time. |
| OUI-1955 | Persistent component render errors can be lost when streaming ends with an unchanged response. | A failed component may look like a successful unchanged response. | Guard: retain error state outside the streamed message; show explicit component error and retry. |
| OUI-1978 | A note with apostrophe/open bracket can swallow later OpenUI statements. | Blank/broken screen risk. | Guard: keep free-form notes out of OpenUI Lang source; pin versions; static fallback. |
| OUI-1962/#1963 | Unresolved inline citations can delete adjacent text. | Evidence panel can silently lose the actual claim. | Build: use explicit source-link components and test missing citation references. |
| OUI-1968 | `MarkDownRenderer` in affected version renders GFM tables/strikethrough/bare links as raw text. | Arbitrage tables and evidence tables can degrade to pipe-delimited text. | Guard: use structured Table components; verify PR #1979 is merged and included before using Markdown GFM. |
| OUI-1972 | Floating DatePicker in affected React UI version is not keyboard accessible. | Watchlist filters inaccessible to keyboard users. | Guard: native date input or verify fix PR #1973 in installed version. |

**Important:** The PR listing on 18 Dec showed #1979 (GFM), #1991 (model-note parsing), and #1973 (DatePicker) as open pull requests. An open PR is not a released fix. Recheck merge status and package release before removing guards.

## 3. Monid validation: how to make the integration claim defensible

Monid's current repository README describes a runtime-discovery architecture:
- `discover` ranks candidate endpoints and can return price, live health, observed p50/p95, and cheaper/better-fit hints.
- Usage may be per call, per result, or per unit such as characters or video seconds.
- `inspect` supplies the endpoint contract.
- The engine validates input schema, executes the provider, settles usage against the raw response envelope, then maps/validates output.
- A vendor non-2xx response may be represented as completed data and settle at zero usage; therefore “run completed” must not be equated with “provider succeeded.”

### Mandatory preflight for every selected endpoint

1. Query the public registry with the exact job term and record the raw JSON response.
2. Record endpoint ID, provider, price amount, currency, billing unit, p50, p95, health, and observation timestamp.
3. Call authenticated Discover for the exact task and region; compare its selected candidates with the public registry.
4. Inspect the selected endpoint and persist the exact input/output schema and docs URL.
5. Run a representative query with a known test product.
6. Validate provider-level status, non-empty result, field presence, product identity, source URL, and currency.
7. Record estimated price and actual settled usage separately.
8. Store run ID and external job ID before polling; persist every state transition.
9. For media, verify the returned artifact contract and immediately copy the asset to durable app storage.
10. Re-run the test before the demo; endpoint health/prices are dynamic.

### Current status by provider family

| Provider family | Current evidence | Status |
|---|---|---|
| TikTok Shop | Current tool page says no endpoints; older indexed material mentions endpoints/tutorials. | Conflicting; live registry required |
| 1688 | Current tool page says no endpoints; older indexed material showed one category endpoint and token pricing. | Conflicting; live registry required |
| Amazon | Monid docs/blog have Amazon examples, including null-price caveat; exact live registry price/health not obtained. | Candidate; live registry required |
| Reddit | Monid tool page exists; exact current endpoint ID/price/health not obtained from registry. | Candidate; live registry required |
| MiniMax/ElevenLabs/HeyGen | Tool pages/tutorials exist; media artifact handling has an open engineering concern. | Candidate; exact endpoint contract + artifact E2E required |

## 4. Product-level validation gates

These are release gates, not nice-to-have polish:

### Data integrity
- A row cannot enter “Arbitrage” unless product identity match passes.
- Variant, pack quantity, unit, market/region, and currency are explicit.
- Missing price is `unknown`, never zero.
- A product's price must have source URL and observation timestamp.
- Snapshot deltas require at least two dated observations.
- A sold-count without a known time window is not “daily sales” or “growth”.

### Economics
- Cost model must distinguish product cost, freight, duties/tax, prep/inbound, marketplace referral/fulfilment, payment, ads, returns, and FX.
- Any omitted cost remains visibly unknown.
- Margin result carries assumptions and a sensitivity range.
- The app must label estimates as estimates; no unsupported “profit guaranteed” wording.

### Monid and cost control
- Discover/Inspect/Run are visible in a judge-facing technical receipt, but do not clutter the seller's primary screen.
- Cost estimate and actual settled cost are separate.
- `COMPLETED` run state is not provider success; inspect provider response/status.
- Retries are bounded and idempotent where possible.
- User must confirm expensive media generation after a visible estimate.

### OpenUI reliability/accessibility
- Pin exact package versions.
- Verify whether fixes are merged into those versions.
- Run streaming-vs-batch parity tests.
- Test apostrophes, brackets, NBSP, nulls, unresolved citations, and component errors.
- Use structured Table/Chart components for critical numeric UI.
- Keyboard-test every filter and action.

## 5. Competitor and leaderboard validation

The official leaderboard page was crawled on 18 Dec 2026. The available extracted content describes the event and shows a small portion of leaderboard content, but does not provide a complete and trustworthy current vote-count table. The public API URL `/api/leaderboard` was not accessible through the web reader in this run.

Therefore:
- competitor list: **incomplete / not verified**
- vote counts: **not verified**
- rank: **not verified**
- direct e-commerce/sourcing/arbitrage overlap: **not verified**

Do not infer votes from search-result snippets or screenshot order. For a valid scan, retrieve the leaderboard API with cursor pagination in a browser or authenticated HTTP client and preserve the JSON plus capture time.

## 6. Revised recommendation

**Keep TrendForge, but do not make unverified integrations the center of the demo.**

The winning demo path should be:
1. Start with one niche and one product.
2. Show source evidence and capture time.
3. Show exact product/variant matching; if ambiguous, explicitly refuse the match.
4. Show true landed-cost inputs and deterministic margin sensitivity.
5. Show a buy / watch / reject decision with assumptions.
6. Show Monid's live endpoint discovery, inspection, run, provider-level outcome, and actual receipt only for endpoints that passed the live preflight.
7. Generate one creative asset only after the economics gate passes.

If TikTok or 1688 endpoints are not available in the live registry on demo day, do not simulate them as live. Use a clearly labeled saved fixture or narrow the demo to the live-verified providers. Never present fixture data as live.

## 7. Sources accessed 18 Dec 2026

### Primary official sources
- Burn The Chat leaderboard/rules: https://www.burnthechat.com/leaderboard/
- Burn The Chat leaderboard API (direct request not accessible in web reader): https://www.burnthechat.com/api/leaderboard
- OpenUI current issues: https://github.com/thesysdev/openui/issues
- OpenUI current PRs: https://github.com/thesysdev/openui/pulls
- OpenUI issue #1972: https://github.com/thesysdev/openui/issues/1972
- OpenUI issue #1978: https://github.com/thesysdev/openui/issues/1978
- OpenUI issue #1939: https://github.com/thesysdev/openui/issues/1939
- OpenUI issue #1940: https://github.com/thesysdev/openui/issues/1940
- OpenUI issue #1944: https://github.com/thesysdev/openui/issues/1944
- OpenUI issue #1945: https://github.com/thesysdev/openui/issues/1945
- OpenUI issue #1955: https://github.com/thesysdev/openui/issues/1955
- OpenUI issue #1962: https://github.com/thesysdev/openui/issues/1962
- OpenUI issue #1963: https://github.com/thesysdev/openui/issues/1963
- OpenUI issue #1968: https://github.com/thesysdev/openui/issues/1968
- OpenUI PR list: https://github.com/thesysdev/openui/pulls
- Monid repository README: https://github.com/monid-ai/monid
- Monid public registry endpoint (direct request not accessible in web reader): https://api.monid.ai/public/v1/endpoints?q=tiktok%20shop
- Monid tools index: https://monid.ai/tools
- Monid TikTok Shop directory: https://monid.ai/tools/tiktok-shop
- Monid 1688 directory: https://monid.ai/tools/1688
- Monid service status: https://status.monid.ai/

### Access/evidence notes
- GitHub issues/PRs and official pages are primary sources.
- Monid tool pages are catalog pages, not proof that a particular user's authenticated key can execute the endpoint.
- Status-page uptime is service-level, not per-endpoint.
- Reddit seller posts are self-reported qualitative evidence, not representative market research.
- The exact public registry JSON and leaderboard API JSON were not retrieved. No p50/p95, endpoint health, or vote counts are invented.
