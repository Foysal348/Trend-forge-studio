# 01 — Independent TrendForge Review
**Access date:** 18 December 2026. L1 = official source directly inspected; L2 = trusted secondary; L3 = inference.

## Attachment check
The four project files `final-plan.md`, `problems.md`, `monid-live-test.md`, `competitors.md` were not found. This is a public-source review and provisional product review, not a complete private-plan audit.

## Step 0 — independent view
1. A winning Application entry should solve a recurring seller decision, not aggregate data alone.
2. Best loop: detect opportunity → validate product identity → calculate economics → decide → monitor.
3. Different tasks need different screens: ranked opportunities, evidence comparison, simulator, watchlist.
4. OpenUI must be the actual interaction surface, not decoration around chat.
5. Monid should supply traceable live evidence, provider status and costs.
6. Amazon, TikTok Shop and 1688 listings are not automatically equivalent products.
7. Margin requires fees, shipping, taxes, duties, returns, ads and FX assumptions.
8. Creative generation adds wow but can distract from the seller decision.
9. Stale or mismatched listings can create plausible but false arbitrage.
10. Under deadline, one reliable vertical slice beats a broad feature checklist.

**Disagreement:** Creative Studio should be downstream of a validated opportunity, not an equal product pillar.

## Executive verdict
**Promising, not yet a proven winner.** Priorities:
1. Evidence-first Opportunity Radar.
2. Product identity/variant matching before cross-market comparison.
3. Deterministic landed-cost and break-even engine.
4. Watchlist/change feed for recurring use.
5. Creative Studio as optional downstream action.

Official Burn The Chat text says Application judging is usefulness, interface fit and polish; it describes an app people would open again tomorrow and expects users to tap/click through interfaces. It also says demo video is required, live link optional, OpenUI must do real work, and Best Use of Monid is a separate $1,500 award shown in the demo. [L1]

## Plan verdict

| Part | Verdict | Exact change | Evidence |
|---|---|---|---|
| Opportunity Radar | Keep/change | Add source, retrieval time, observed time, freshness, match confidence and rank rationale. Separate observed facts from estimates. | L3 |
| Arbitrage Matrix | Keep/change | Require variant equivalence; show FX, freight, duties, fees, returns and missing fields. Add NOT_COMPARABLE. | L3 |
| Margin Simulator | Keep/change | Typed deterministic function; landed cost, contribution, break-even, sensitivity and downside. | OpenUI docs L1; product design L3 |
| Creative Studio | Change | Gate behind profitable candidate; ship one brief + image first; defer voice/video pending artifact test. | Monid repo L1; inference L3 |
| Architecture/API | Change | Server-side adapter; persist run ID before polling; validate provider status; retry budget, idempotency and cost ledger. | Monid docs L1 |
| Monid endpoint choices | Not verified | Re-run discover/inspect/run and record endpoint ID, schema, price model, p50/p95, health and actual receipt. | Limitation |
| Caching | Keep/change | Cache by provider+endpoint+query+market+variant; retain timestamps and TTL; visibly mark stale. | L3 |
| Work split | Change | Data adapters owner; identity/economics owner; UI/demo owner; one integrator owns schemas/release gates. | L3 |
| Timeline | Change | Freeze one niche and one end-to-end journey; remove extras not needed for that journey. | L3 |
| Polish | Keep/change | Prioritize loading, empty, partial, stale, timeout, malformed payload, currency mismatch and missing-cost states. | L3 |
| Risks/fallbacks | Keep/change | COMPLETED is not provider success; inspect `providerResponse.httpStatus`. | Monid docs L1 |
| Demo | Change | One journey: niche → evidence → product match → landed margin → watchlist → optional creative. Show one honest failure. | L3 |
| Submission | Keep/change | Repo/install, ~1-minute demo, public tagged post, live-vs-simulated labels and run receipts. | Official rules L1 |

## Product corrections
### Product identity
Compare brand/model, variant, size, colour, material, pack count, dimensions/weight, included accessories and images. Return:
- `MATCH_CONFIRMED`
- `MATCH_POSSIBLE`
- `NOT_COMPARABLE`

Only confirmed matches should feed a high-confidence arbitrage score.

### Margin model
`Landed cost = supplier price + sourcing + freight + insurance + duties + non-recoverable tax + handling`

`Contribution = net selling price - landed cost - marketplace/payment fees - fulfilment - expected returns/refunds - variable ad cost`

`Contribution margin % = contribution / net selling price × 100`

Show observed values, user-entered assumptions, provider estimates and calculated results separately. Do not call it “profit” if fixed overhead or tax treatment is excluded.

### Watchlist
Save a candidate, persist a source snapshot, refresh manually, compare prior/current price and contribution, show deltas and freshness. Do not claim scheduled daily monitoring without a scheduler.

## Overclaims to avoid
- “Real-time” → say live retrieval where available; timestamp shown.
- “Best opportunity” → ranked candidate based on disclosed signals.
- “Profitable arbitrage” → estimated contribution under visible assumptions.
- “Four marketplaces integrated” → list only actually tested sources and scope.
- “Actual cost receipt” → distinguish endpoint rate from actual run cost.
- “Video/audio via Monid” → claim only after artifact retrieval/playback test.
- “Daily monitoring” → do not claim without scheduled refresh.

## Additions ranked
1. Watchlist + change feed.
2. Product match confidence.
3. Landed-cost + break-even engine.
4. Live source health + actual cost ledger.
5. Profitability-gated creative brief.

Exact endpoint IDs, prices and latency for these additions are not verified in this package.

## Competitor position
Leaderboard page showed “Reconnecting…” and “Couldn’t load the leaderboard.” Current names, votes and ranks are not verified. Differentiate from dashboards with decision workflow; Amazon tools with cross-market sourcing; sourcing tools with landed economics; calculators with product matching; creative tools with profitability-gated creative; Monid builds with transparent run receipts.

**Decision: GO with scope correction.** Do not expand providers until one niche works end-to-end.
