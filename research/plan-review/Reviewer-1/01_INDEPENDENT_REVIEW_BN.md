# TrendForge Studio — Independent Plan Review & Deep Research
**Review date:** 18 December 2026  
**Track:** Burn The Chat — Application  
**Review stance:** Independent, critical, evidence-first  
**Attachment status:** The four requested files were not available in this conversation or retrievable from the Library. This report does not claim to have read them.

## 1. Attachment check and scope

Missing:
- `docs/plan/final-plan.md`
- `research/synthesis/problems.md`
- `research/synthesis/monid-live-test.md`
- `research/synthesis/competitors.md`

The review therefore cannot verify:
- the exact architecture/API routes or work split in the plan;
- the descriptions and statuses of P1–P45;
- the exact four live-tested Monid endpoints, their measured prices/latencies;
- previous competitor scores and vote counts.

I reviewed the project only from the context supplied in the prompt: TrendForge Studio, its four screens, and its named source platforms. Where plan-specific evidence is missing, the verdict is explicitly conditional.

Evidence levels:
- **L1:** directly opened primary source or live page.
- **L2:** trusted secondary source.
- **L3:** inference/recommendation.

## 2. Step 0 — Independent view before reading the plan

1. A winning Application-track product should help a seller make a better decision, not merely display scraped data.
2. The best core workflow is niche → evidence-backed opportunity → exact product/variant match → landed-cost comparison → profit/risk decision.
3. Four screens are defensible only if they share one product identity, assumptions, and evidence trail.
4. The biggest risk is false arbitrage caused by comparing different variants, pack sizes, regions, shipping terms, or delivery contexts.
5. Live data is not automatically trustworthy: freshness, sample size, source region, and missing fields must be visible.
6. Monid usage is not proven by showing a few API calls. The demo should show Discover → Inspect → Run → poll → actual cost and provider result.
7. The Margin Simulator is a strong differentiator if it is deterministic, explainable, and does not silently treat unknown costs as zero.
8. AI creative generation is attractive but should not displace the seller's core purchase decision.
9. The most damaging failure is a polished screen showing a wrong margin or a false “winning” supplier.
10. The demo should tell one real product story from evidence to a buy/no-buy decision, not tour four disconnected screens.

**Independent disagreement with the likely plan emphasis:** I would allocate more effort to identity resolution, cost correctness, and data provenance, and less to the number of creative-generation modalities.

## 3. Executive verdict

**Direction: KEEP, but CHANGE the product emphasis.** TrendForge can be competitive, but there is not enough evidence to call it a winner yet. The most important changes are:

1. Make data correctness a first-class system: product/variant matching, region, unit normalization, source freshness, null handling, and endpoint-level failure states.
2. Make Margin Simulator the central screen: landed cost, freight, duties, marketplace fees, PPC, returns, break-even, and sensitivity analysis.
3. Make Monid visible and auditable: dynamic endpoint discovery, schema inspection, async lifecycle, actual cost receipts, and provider-level status.

## 4. Plan verdict table

| Part | Verdict | Reason | Exact change | Evidence |
|---|---|---|---|---|
| Opportunity Radar | Change | A “trend” based on one unstable feed or lifetime sold-count is not a defensible demand signal. TikTok category feeds can be reshuffled and repeated calls may have no products in common. | Show source, region, capture time, sample size, and whether the sales count has a known time window. Pool and deduplicate multiple calls where the chosen endpoint requires it. Do not label lifetime/snapshot counts as weekly growth. | L1 Monid TikTok research guide; L3 recommendation |
| Arbitrage Matrix | Change | A low shelf price can be a different pack size or SKU. Amazon product lookups can return null price; TikTok price depends on region. | Require identity match evidence: normalized title, brand/model, variant, pack size, unit, and region. Put unmatched or ambiguous rows in a separate “Needs review” group; do not rank them as arbitrage. | L1 Monid Amazon/TikTok guides; L3 recommendation |
| Margin Simulator | Keep; expand | A local deterministic `Query()` interaction with no LLM per click is a strong UX and cost advantage. But “margin” is misleading if landed costs and selling costs are absent. | Make it the main decision screen. Add product cost, freight allocation method, duty/tariff, prep/inbound, marketplace fees, payment fees, PPC, returns/defects, FX, and tax assumptions. Display net profit/unit, break-even price, ROI, and downside scenarios. Unknown values must remain “unknown,” not zero. | L1 seller discussions; L3 recommendation |
| Creative Studio | Change | Media generation is a wow feature but adds cost, latency, async handling, and asset persistence risk. | Keep it optional and downstream of a product decision. Default to one product image concept; voice/video are explicit paid actions with pre-run estimates and user approval. Save generated files to durable app storage immediately. | L1 Monid media docs and GitHub issue #170 |
| Architecture and API routes | Change (provisional) | The actual `final-plan.md` was missing, so current route names and architecture cannot be audited. Browser-side provider keys and direct untracked runs would be unsafe. | Use a server-side Monid adapter and typed internal routes: `/api/opportunities`, `/api/products/:id/sources`, `/api/arbitrage`, `/api/simulations`, `/api/creative/runs`, `/api/runs/:runId`, `/api/watchlist`. Persist raw response, normalized record, provider status, actual cost, source timestamp, and run ID. | L1 Monid API docs; L3 route proposal |
| Monid endpoint choices | Change | Directory availability and prices are dynamic; per-call, per-result, per-token, per-character, and per-second billing differ. | Discover and inspect each selected endpoint before first use and when refreshing the catalog. Set a hard `maxCost` where supported; read actual cost from run result. Never hard-code price as a permanent truth. | L1 Monid docs/repository; L3 recommendation |
| Caching | Change | Caching is necessary for repeat use and cost control, but a cache key that ignores region/variant/delivery context can create false comparisons. | Cache key must include provider, endpoint, query, region, currency, delivery location, variant/pack size, and relevant options. Store `fetched_at`, expiry, raw payload, and source URL. Use separate TTLs for volatile price vs. slower review/sentiment data. | L3 recommendation |
| Work split | Not verifiable | Work-split file/plan unavailable. | Assign clear owners: (1) Monid/data adapter + persistence, (2) OpenUI screens + interaction states, (3) product economics/normalization + QA/demo. One integration owner must own end-to-end acceptance. | L3 |
| Timeline | Change (provisional) | On 18 Dec there are roughly two days before the submission deadline. A full multi-provider creative pipeline is high risk. | Freeze feature scope by 19 Dec. Prioritize one complete niche-to-decision flow, one tested creative asset, demo recording, and submission. Do not add new providers after end-to-end QA starts. | L1 official rules; L3 recommendation |
| Polish list | Change | Polish should protect trust, not only visual appearance. | Add explicit states: loading, partial results, provider error, empty result, stale result, ambiguous match, missing price, and cost unknown. Add source freshness, confidence, and actual cost receipts. Keyboard-test every control. | L1 OpenUI issue list; L3 recommendation |
| Risks and fallbacks | Change | A provider run can complete while the provider returns an error; async jobs can take 1–120 seconds; output artifacts can require separate downloads. | Separate Monid run status from `providerResponse.httpStatus`. Preserve run IDs. Retry only retryable cases. Fallback to another endpoint only after schema/price inspection. Never replace missing data with fabricated defaults. | L1 Monid API docs and repo issues |
| Demo story and video | Keep; sharpen | Application judging values usefulness, interface fit, and polish. | Use one real niche and one real candidate. Show source evidence → product identity match → arbitrage comparison → editable profit assumptions → buy/no-buy decision → optional creative. Show one Monid receipt and one honest provider failure/unknown state. | L1 official Burn The Chat page; L3 recommendation |
| Submission | Keep; verify | Official rules require repo/link details and an approximately one-minute demo video, plus a public X/LinkedIn post tagging OpenUI. A live deployment is optional. | Submit before 20 Dec 11:59 PM PT. Select Best Use of Monid and visibly demonstrate Monid. Verify public post and accepted leaderboard entry. | L1 official rules |

## 5. Coverage corrections

### 5.1 Overclaims to avoid

Because `problems.md` and the plan’s Section 8 were missing, I cannot name or reclassify individual P-items. These are project-level claims that should be treated as unproven until the attached evidence is checked.

| Potential claim | Why it may be an overclaim | Required proof |
|---|---|---|
| “Live TikTok Shop data” | Endpoint behavior differs by route/region; category results may be unstable and counts may lack a reporting period. | Live run IDs, region, endpoint, response sample, timestamp, repeatability test. |
| “Live Amazon price” | A tested ASIN lookup returned a null price despite a successful provider response. | Delivery-context test and null-rate measurement across a sample. |
| “1688 sourcing data” | A directory endpoint exists, but its price is token-metered and the actual input/output schema and coverage need a live inspect/run. | Current inspect response and at least 3 successful representative product queries. |
| “Arbitrage opportunity” | Search results can be different pack sizes, variants, or regions. | Same-variant match evidence and price-per-unit normalization. |
| “Accurate margin” | It is not accurate if duties, freight, prep, FBA fees, PPC, returns, FX, or taxes are omitted. | Transparent cost model and sensitivity test. |
| “Creative Studio generates images, voice, and video” | Generation can be asynchronous; some media routes return links rather than bytes; files need durable storage. | One successful end-to-end generation, download, persistence, and playback test per modality. |
| “Cost receipts always visible” | A pending/failed run may not yet have final cost; displayed catalog price is not actual billed cost. | Store and show both estimate and final run cost, clearly labeled. |
| “Watchlist tracks daily changes” | A daily query without persisted snapshots and stable identifiers is not trend tracking. | Dated immutable snapshots and delta calculations. |

### 5.2 Cheap wins skipped

1. Add `Unknown`/`Missing` instead of rendering missing prices as zero.
2. Normalize price per unit and pack size before sorting.
3. Display region and delivery context beside every price.
4. Store snapshots instead of overwriting yesterday’s result.
5. Add a “Why this match?” panel with identity evidence.
6. Add a pre-run cost estimate and a post-run actual receipt.
7. Show the age of each source and mark stale rows.
8. Add a one-click “recheck this candidate” action.
9. For Amazon, show one-star complaint themes and exact review sample count.
10. Add an “assumptions incomplete” warning before a margin result is called profitable.

### 5.3 P1–P45 and P12

- **P1–P45 status recheck: BLOCKED.** The inventory file is missing, so it is impossible to re-check every open P-item or determine whether the new findings duplicate existing items.
- **P12 watchlist with daily changes:** if P12 means a persisted watchlist with day-over-day price/rank/sold-count deltas, bring it back. If it only means rerunning a search daily, do not call it a watchlist.
- Before classifying any item as “new,” compare it with the missing P1–P45 descriptions. The N-labels below are provisional and may need to become “extends Pxx.”

## 6. New important problems and usefulness scoring

Scoring: a/b/c/d/e are each 0–5. Total = `3a + 3b + 2c + 2d + 2e`, maximum 60.  
Status is the state visible on the source at review time. “Open PR” does not mean merged.

| ID | Problem | Platform | Who | Severity | Status | Source | Level | a b c d e | Total /60 | Recommendation |
|---|---|---|---|---|---|---|---|---|---:|---|
| N1 | Apify endpoint price cards can drift from provider’s live rates; 10/67 endpoints were reported mismatched in a Nov 24 audit. | Monid | TrendForge backend, finance-conscious sellers | High | Open/backlog issue #290 | https://github.com/monid-ai/monid/issues/290 | L1 | 5 5 5 3 4 | 54 | **Build in:** Monid adapter stores catalog estimate and actual run cost; inspect before use; enforce per-run spend ceiling; never use a hard-coded rate as actual charge. |
| N2 | Async timeout may discard external job ID, making a long-running task unrecoverable. | Monid | Creative Studio, scraper jobs | High | Open issue #26 | https://github.com/monid-ai/monid/issues/26 | L1 | 5 4 5 4 3 | 51 | **Guard only:** persist every `runId`/external job ID before polling; preserve state on timeout; provide retry/reconcile UI. |
| N3 | Unrecognized provider task statuses may stop polling too early. | Monid | Creative Studio, data refresh jobs | High | PR #423 open in live PR list | https://github.com/monid-ai/monid/pulls | L1 | 5 4 5 4 4 | 53 | **Build in:** poll known nonterminal/unknown statuses with bounded backoff; stop only on known terminal status or explicit timeout; keep run ID visible. |
| N4 | Engine binary/multipart/large artifact support is an open concern; issue names media routes and says about 30 hosted endpoints are blocked. | Monid | Creative Studio | High | Open issue #170; PR #406 visible as open | https://github.com/monid-ai/monid/issues/170 | L1 | 5 5 5 4 2 | 52 | **Guard only:** use only a media endpoint whose current inspect/run contract is verified; download returned asset promptly; persist to own storage; do not assume raw binary works. |
| N5 | Undeclared query/body parameters are being rejected by a new engine PR; incorrect guessed fields can break calls. | Monid | Backend integration | Medium | PR #424 open in live PR list | https://github.com/monid-ai/monid/pulls | L1 | 4 4 5 3 4 | 48 | **Guard only:** use exact inspected input schema; validate request before run; add fixture tests for every endpoint. |
| N6 | `price.amount` response shape has been reported as object `{value,currency}` while docs described a number. | Monid | Cost estimator and receipt UI | High | Open issue #109 | https://github.com/monid-ai/monid/issues/109 | L1 | 4 4 5 3 4 | 48 | **Build in:** schema-validate and normalize `price.amount.value` + currency; preserve raw price object; fail closed if unknown. |
| N7 | TikTok category feed can be reshuffled between identical calls; documented field names/page size differ from observed payload; region defaults can return “not found” while billing. | Monid/TikTok | Opportunity Radar | Critical | Official Monid guide documents these observed behaviors | https://monid.ai/tutorial/how-to-monid-tiktok-shop | L1 | 5 5 5 4 3 | 54 | **Build in:** explicit region; pool multiple calls where needed; deduplicate by stable product ID; sort locally; snapshot observations; never infer a time-window trend from lifetime sold count. |
| N8 | Amazon product lookup may return null price; search is per-result and result count varies; pack-size and variant mismatches can make the cheapest row the wrong item. | Monid/Amazon | Arbitrage Matrix | Critical | Official Monid guide documents null price and per-result billing; seller posts describe pack-size/landed-cost pain | https://monid.ai/blog/guides/how-to-use-the-amazon-product-api-in-your-agent | L1 | 5 5 5 4 3 | 54 | **Build in:** identity matcher + pack-size parser + price-per-unit calculation; preserve null; request delivery context; put ambiguous matches in a separate group. |
| N9 | 1688 category search is token-metered, not a flat per-call fee; only one endpoint is listed on the current 1688 directory page. | Monid/1688 | Arbitrage Matrix, sourcing workflow | High | Current directory lists `/1688/category` | https://monid.ai/tools/1688 | L1 | 4 4 5 4 4 | 50 | **Build in:** show estimated token-based cost before call and actual cost after; cap result size; inspect schema; label MOQ/variant/availability only if actually returned. |
| N10 | Markdown tables/links and inline citations have rendering gaps; unresolved citations can delete adjacent text. | OpenUI | Evidence tables, source receipts | High | Issues #1962/#1963/#1968; PRs #1998/#1979 visible open | https://github.com/thesysdev/openui/issues/1962 | L1 | 4 5 4 3 4 | 49 | **Build in:** use native Table/list/source-link components for evidence; do not rely on citation syntax in MarkDownRenderer until fixes are merged and tested. |
| N11 | Model note containing apostrophe/unclosed bracket can swallow following OpenUI Lang statements and render a blank UI. | OpenUI | All screens | Critical | Issue #1978; fix PR #1991 appears in current open PR list | https://github.com/thesysdev/openui/issues/1978 | L1 | 5 5 3 4 4 | 52 | **Guard only:** pin current package versions; strip model commentary from OpenUI Lang; test apostrophe/bracket cases; render a static fallback on parser failure. |
| N12 | Floating DatePicker is not keyboard reachable in affected OpenUI React UI versions. | OpenUI | Watchlist filters | Medium | Issue #1972; fix PR #1973 appears in current open PR list | https://github.com/thesysdev/openui/issues/1972 | L1 | 2 2 1 1 5 | 26 | **Guard only:** use a native accessible date input or verify the accessible-button fix in the exact package version. |

### Notes on OpenUI issue status

- The LineChart null-to-zero issue #1611 is marked **Done** and linked to fix commits in the live issue. Do not count it as an unresolved new bug; still test the exact package version in use. https://github.com/thesysdev/openui/issues/1611
- OpenUI’s release page lists `@openuidev/react-ui@0.20.6`, `@openuidev/react-lang@1.3.1`, `@openuidev/lang-core@1.3.1`, and `@openuidev/server@0.9.3`; server 0.9.3 was released Dec 17. Pin versions and verify the relevant fixes in the package, rather than assuming a PR is merged. https://github.com/thesysdev/openui/releases
- The `@Each` stable-ID issue #1989 is specifically described for the Swift renderer. It is not automatically a React-app blocker. https://github.com/thesysdev/openui/issues/1989
- Dashboard chart palette issue #1602 is relevant if using `@openuidev/dashboard-library`; it may not affect custom React components. https://github.com/thesysdev/openui/issues/1602

## 7. Monid endpoint shortlist and current public prices

**Important limitation:** Monid’s repository says `discover` returns price, live health, and observed p50/p95 latency. However, I could not retrieve the exact public registry API response for each query in this research environment. The public tool pages below expose price and endpoint descriptions, but do not expose endpoint-specific p50/p95. Therefore **p50/p95 and per-endpoint health are “not verified” for every row**. The overall Monid status page showed API 99.995% uptime at 18 Dec 2026 15:16 UTC; this is not a substitute for per-endpoint health.

| Job | Endpoint | Public price shown | Billing unit / caveat | p50/p95 | Health |
|---|---|---:|---|---|---|
| TikTok keyword search | AnyAPI `/tiktok_shop.search` | $0.00095–$0.0015 | Per call; `soldCount` has no declared time period; treat as snapshot | Not verified | Not verified |
| TikTok product search | TikHub `/api/v1/tiktok/shop/web/fetch_search_products_list_v2` | $0.0010 | Per call; directory describes Mobile, US only | Not verified | Not verified |
| TikTok category feed | TikHub `/api/v1/tiktok/shop/web/fetch_products_by_category_id` | $0.001 (official tutorial observation) | Per call; feed reshuffles; pool and deduplicate | Not verified | Not verified |
| Amazon keyword search | Apify `/axesso_data/amazon-search-scraper` | $0.0001 | Per result; one page may return variable number of rows | Not verified | Not verified |
| Amazon ASIN lookup | Litescrape `/amazon/product` | $0.00015 | Per call; Nov 30 test returned null price and missing description for one ASIN | Not verified | Not verified |
| 1688 category search | MrScraper `/1688/category` | $0.001 | Per token; inspect exact token definition and actual run cost | Not verified | Not verified |
| Reddit keyword search | Litescrape `/reddit/search` | $0.00015 | Per call | Not verified | Not verified |
| Reddit free search | `/free/reddit/search` | $0.00 | Shared free pool: 50 calls/hour and 200/day across Reddit/TikTok/YouTube | Not verified | Not verified |
| MiniMax image | `/v1/image_generation` | $0.0035 | Per result | Not verified | Not verified |
| MiniMax H3 Max Turbo video | `/v1/video/minimax-h3-max-turbo` | From $0.025 | Per generated second | Not verified | Not verified |
| ElevenLabs TTS | `/text-to-speech` | $0.04–$0.08 | Per 1K characters; hosted download link is time-limited; download promptly | Not verified | Not verified |
| HeyGen text-to-video | `/v1/video/heygen-video-1-t2v` | From $0.02 | Per generated second | Not verified | Not verified |
| HeyGen TTS | `/text-to-speech` | $0.004–$0.03 | Per 1K characters | Not verified | Not verified |

Source URLs:
- TikTok directory: https://monid.ai/tools/tiktok-shop
- TikTok live behavior guide: https://monid.ai/tutorial/how-to-monid-tiktok-shop
- Amazon lookup: https://monid.ai/blog/guides/how-to-use-the-amazon-product-api-in-your-agent
- Amazon research: https://monid.ai/tutorial/how-to-monid-amazon-research
- 1688: https://monid.ai/tools/1688
- Reddit: https://monid.ai/tools/reddit
- Free Reddit/TikTok: https://monid.ai/lp/free-social-api
- MiniMax: https://monid.ai/tools/minimax
- ElevenLabs: https://monid.ai/tutorial/how-to-monid-ai-voice-and-audio
- HeyGen: https://monid.ai/tools/heygen
- Monid API status: https://status.monid.ai/

## 8. Ranked additions

The ranking below estimates product/judging impact, not a guaranteed score.

### 1. “Decision Receipt” — evidence, assumptions, and uncertainty in one view
- **Screen:** Opportunity Radar → Arbitrage Matrix → Margin Simulator.
- **Visible behavior:** Each recommendation has source chips, capture time, region, match confidence, sample count, missing fields, and “why this is/ is not comparable.”
- **Monid endpoints:** TikTok search (`$0.00095–$0.0015/call`); Amazon search (`$0.0001/result`); 1688 category (`$0.001/token`); Reddit search (`$0.00015/call` or free pool).
- **OpenUI:** cards, badges, table, source links, collapsible evidence, warning states.
- **Why it helps:** Makes the product trustworthy and gives the judge a visible reason to believe the answer.

### 2. “True Landed Cost” — a margin engine sellers can act on
- **Screen:** Margin Simulator.
- **Visible behavior:** Edit freight allocation (unit/weight/volume/value), duties, fees, PPC, return rate, and FX. Show base/best/worst scenarios, break-even price, profit per unit, and cash tied up.
- **Monid endpoints:** 1688 category (`$0.001/token`), Amazon search (`$0.0001/result`), Amazon product (`$0.00015/call`), Google Shopping Litescrape (`$0.00015/call` as described in Monid’s 1688/comparison guide).
- **OpenUI:** editable number inputs, segmented controls, slider, KPI cards, scenario table, deterministic local calculations.
- **Why it helps:** Directly addresses recurring seller pain around freight, fees, pack size, and margin erosion.

### 3. P12 — Watchlist with real daily deltas
- **Screen:** Opportunity Radar / Watchlist.
- **Visible behavior:** Save a candidate; daily snapshots show price/rank/sold-count movement, last checked time, and alerts. A trend only appears after multiple dated snapshots.
- **Monid endpoints:** Amazon keyword search (`$0.0001/result`); TikTok search (`$0.00095–$0.0015/call`); Reddit search (`$0.00015/call` or free pool).
- **OpenUI:** watchlist cards, delta badges, sparklines, filters, notification preferences.
- **Guard:** TikTok `soldCount` lacks a time period; compare stored snapshots, not lifetime counts. Avoid excessive cadence because Amazon search is per-result.

### 4. “Supplier & Listing Risk Radar”
- **Screen:** Arbitrage Matrix.
- **Visible behavior:** Surface MOQ/pack-size ambiguity, variant mismatch, listing restrictions if sourced, low-review confidence, recurring one-star complaints, and supplier uncertainty.
- **Monid endpoints:** 1688 category (`$0.001/token`); Amazon one-star reviews (guide shows `$0.0009/review` in one route); Reddit search (`$0.00015/call`).
- **OpenUI:** risk badges, review-theme list, supplier comparison table, “needs manual verification” status.
- **Guard:** Do not infer supplier reliability, certification, or listing eligibility unless the endpoint actually returns evidence.

### 5. “Creative Pack” — one useful ad asset, not an uncontrolled media suite
- **Screen:** Creative Studio.
- **Visible behavior:** Create one product hero image and optional voiceover; video is a deliberate second step after previewing its cost.
- **Monid endpoints:** MiniMax image (`$0.0035/result`); ElevenLabs TTS (`$0.04–$0.08/1K chars`); HeyGen text-to-video (`from $0.02/second`) or MiniMax H3 Max Turbo (`from $0.025/second`).
- **OpenUI:** prompt editor, asset preview, model/price selector, explicit generate button, run status, download/save.
- **Guard:** verify exact artifact contract and download/persist outputs. Monid issue #170 describes binary/multipart/large artifact limitations; do not assume every media endpoint is equally usable.

## 9. Competitor pressure

### Live leaderboard result

The official leaderboard page loaded its shell but displayed “Reconnecting…” and “Couldn’t load the leaderboard.” I could not retrieve the API’s cursor-paginated results. Therefore:

- Current competitor names: **not verified**
- Current vote counts: **not verified**
- TrendForge’s current rank/votes: **not verified**
- Direct overlap with any named build: **not verified**

Official page: https://www.burnthechat.com/leaderboard/

### How to differentiate if overlapping builds appear

| Overlap category | TrendForge differentiation |
|---|---|
| E-commerce research dashboards | Show a decision and its evidence, not just a list of products. |
| Sourcing/arbitrage tools | Same-variant/pack-size matching and price-per-unit normalization, with explicit unknowns. |
| Seller profit calculators | Landed-cost sensitivity and cash tied up, not just revenue minus product cost. |
| AI ad creative tools | Only generate assets after a product passes the economics gate; tie creative back to the selected product. |
| Heavy Monid integrations | Show live Discover/Inspect/Run, actual billed cost, provider status, and a useful outcome. |

### Public rules and judge criteria

The official Application track is judged on usefulness, interface fit, and polish. The demo video is required; a live link is optional. Best Use of Monid is a $1,500 bonus and must be selected on the entry and shown in the demo. Hottest Build is based on valid public upvotes; one vote per person per build, fake votes can disqualify. Submissions close 20 Dec 2026 at 11:59 PM PT; voting closes 21 Dec at 11:59 PM PT; winners are announced Dec 22.

Bangladesh time for submission deadline: **21 Dec 2026, 1:59 PM (UTC+6)**.

## 10. What I could not verify

1. The four requested attachments and all content in them.
2. Exact P1–P45 descriptions and current status of each open P-item.
3. Whether the proposed new N-items duplicate or extend existing P-items.
4. The exact API routes, work split, timeline, polish checklist, and risk list from `final-plan.md`.
5. The exact four endpoint tests, measured prices, and measured latencies in `monid-live-test.md`.
6. Endpoint-level live p50/p95 latency and health from the public registry API. Monid’s repo describes these as discover fields, but I could not retrieve the exact registry response.
7. Current leaderboard entries, competitor names, and vote counts.
8. Current public X/LinkedIn/Discord posts from judges praising specific projects. No reliable source-backed judge-taste quote was verified.
9. Whether PRs #406, #423, #424, #1979, #1991, #1998, and #1973 have merged after the listing was read.
10. Whether the exact MiniMax/ElevenLabs/HeyGen endpoints intended by TrendForge have been successfully run and their output files persisted by the project.

## 11. All sources (accessed 18 Dec 2026 unless noted)

### Official Burn The Chat
- https://www.burnthechat.com/ — rules, prizes, tracks, deadlines.
- https://www.burnthechat.com/rules/ — submission and judging rules.
- https://www.burnthechat.com/leaderboard/ — leaderboard currently failed to load.

### OpenUI
- https://github.com/thesysdev/openui/issues — live issue list.
- https://github.com/thesysdev/openui/pulls — live PR list.
- https://github.com/thesysdev/openui/releases — package versions/releases.
- https://github.com/thesysdev/openui/issues/1978 — model note/parser issue.
- https://github.com/thesysdev/openui/issues/1972 — DatePicker keyboard accessibility.
- https://github.com/thesysdev/openui/issues/1989 — stable IDs for dynamic Swift lists.
- https://github.com/thesysdev/openui/issues/1962 — unresolved citations can delete text.
- https://github.com/thesysdev/openui/issues/1963 — inline citation behavior.
- https://github.com/thesysdev/openui/issues/1968 — Markdown GFM rendering.
- https://github.com/thesysdev/openui/issues/1611 — LineChart missing values; marked Done.
- https://github.com/thesysdev/openui/issues/1602 — dashboard chart palette theming.

### Monid
- https://github.com/monid-ai/monid/issues — live issue list.
- https://github.com/monid-ai/monid/pulls — live PR list.
- https://github.com/monid-ai/monid/issues/290 — Apify price drift.
- https://github.com/monid-ai/monid/issues/264 — settlement reconciliation.
- https://github.com/monid-ai/monid/issues/170 — binary/multipart/artifact support.
- https://github.com/monid-ai/monid/issues/26 — async timeout/run-state recovery.
- https://github.com/monid-ai/monid/issues/109 — discover/inspect price shape.
- https://docs.monid.ai/ — API overview.
- https://docs.monid.ai/api/run.html — async run and polling.
- https://docs.monid.ai/api/runs.html — run/provider status distinction.
- https://docs.monid.ai/guide/pricing.html — per-call/per-result pricing.
- https://monid.ai/tools/tiktok-shop — current TikTok directory.
- https://monid.ai/tutorial/how-to-monid-tiktok-shop — TikTok live behavior test.
- https://monid.ai/blog/guides/how-to-use-the-amazon-product-api-in-your-agent — Amazon ASIN lookup and null-price example.
- https://monid.ai/tutorial/how-to-monid-amazon-research — Amazon research workflow.
- https://monid.ai/tools/1688 — 1688 endpoint and token price.
- https://monid.ai/tools/reddit — Reddit endpoint directory.
- https://monid.ai/lp/free-social-api — free Reddit/TikTok/YouTube calls and limits.
- https://monid.ai/tools/minimax — MiniMax image/video/voice tools.
- https://monid.ai/tutorial/how-to-monid-ai-voice-and-audio — ElevenLabs pricing and expiring links.
- https://monid.ai/tools/heygen — HeyGen endpoint directory.
- https://status.monid.ai/ — overall Monid service status.
- https://github.com/monid-ai/monid — README describes discover health/p50/p95 fields.

### Seller pain (self-reported community evidence; not a representative survey)
- https://www.reddit.com/r/FulfillmentByAmazon/comments/1ybz6xj/best_way_to_allocate_freight_an_8_product_really/ — freight allocation and landed cost, 3 Dec 2026.
- https://www.reddit.com/r/FulfillmentByAmazon/comments/1yd2hlc/what_started_breaking_when_we_scaled_on_amazon/ — unit-level landed cost and inventory cash, 5 Dec 2026.
- https://www.reddit.com/r/AmazonFBA/comments/1yjyj9o/expectations/ — profit after fees/ads and buy-box erosion, 14–16 Dec 2026.
- https://www.reddit.com/r/FulfillmentByAmazon/comments/1wl9jv1/anyone_elses_all_in_amazon_cost_now_eating_close/ — reported Amazon cost stack, 20 Sep 2026.

---
**Bottom line:** Keep TrendForge, but make it the seller’s evidence-backed “should I buy this?” decision engine. The four screens should be a coherent workflow, not four equal-weight features. Restore P12 if it means persistent snapshots and useful deltas. Do not claim a winning margin, a verified arbitrage, or a successful media run until the evidence and the run receipt support it.
