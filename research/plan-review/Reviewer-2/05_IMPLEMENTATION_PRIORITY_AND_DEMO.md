# 05 — Implementation Priorities & Demo

## Scope freeze
### Must ship
1. One selected niche.
2. Opportunity Radar with evidence and timestamps.
3. Product identity/variant comparison.
4. Deterministic landed-cost and contribution calculation.
5. Save to Watchlist and compare second snapshot.
6. Monid receipt with provider, endpoint, run ID, status and actual cost.
7. One real OpenUI workflow.
8. One creative output only if media path passes.

### Defer
- Multiple video providers.
- Voice generation if binary transport is not proven.
- Automated daily alerts without scheduler.
- Unverified marketplaces or unsupported sources.
- “Real-time” claims without measured freshness.

## Suggested API boundaries
- `/api/opportunities/search`
- `/api/products/match`
- `/api/margin/calculate`
- `/api/watchlist`
- `/api/watchlist/:id/refresh`
- `/api/creative/generate`

Backend modules: MonidAdapter, ProviderNormalizer, ProductIdentityMatcher, deterministic MarginEngine, SnapshotStore, CostLedger, RunRecoveryWorker. Never send Monid key to browser.

## Data contracts
Source record: provider, endpoint, run_id, provider_http_status, retrieved_at, source_observed_at, market, currency, product_identity, variant_attributes, evidence_ref, normalized_fields, freshness_state, cost_estimate, actual_cost.

Product match: status, confidence, matched_attributes, conflicts, missing_attributes, explanation.

Margin output: landed_cost, fees, fulfilment, expected_returns, ad_cost, contribution, contribution_margin_pct, break_even_price, assumptions, excluded_costs.

## Release gates
| Gate | PASS evidence |
|---|---|
| G0 | Every chosen endpoint has current discover/inspect schema and live receipt. |
| G1 | Malformed, empty and provider-error payloads cannot become successful empty data. |
| G2 | Equivalent variant fixture matches; intentionally different pack/size is rejected or uncertain. |
| G3 | Unit tests for percentage/flat fees, FX, duties, returns, break-even and edge cases. |
| G4 | Watchlist before/after snapshots produce correct deltas and freshness. |
| G5 | OpenUI controls and loading/error states work; stream failure tests pass. |
| G6 | Monid run ID, provider status, price model and actual cost persisted. |
| G7 | Media artifact stored, retrieved and playable if feature enabled. |
| G8 | Incognito tester completes full journey without manual intervention. |

## One-minute demo
0–8s: enter one niche and request opportunities.
8–18s: show ranked candidate with evidence/source timestamps.
18–28s: inspect cross-market product identity; demonstrate mismatch warning if appropriate.
28–40s: adjust shipping/ad cost in simulator; contribution and break-even update deterministically.
40–50s: save to Watchlist, refresh second snapshot and show change.
50–60s: show Monid run receipt: endpoint, provider, run ID, provider status and actual cost. Optional creative only if fully working.

## Deadline
Official deadline: Dec 20, 2026 11:59 PM PT. Bangladesh UTC+6; December Pacific Standard Time UTC−8, so deadline converts to Dec 21, 2026 13:59 Bangladesh time. Confirm schedule has not changed before submission.
