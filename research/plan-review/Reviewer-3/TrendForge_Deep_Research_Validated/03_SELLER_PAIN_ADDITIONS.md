# 03 — Seller pain and product additions
Research date: 18 December 2026.

## Recurring seller pain signals
Reviewed public Reddit threads discuss:
- Actual net margin after PPC and landed factory cost; a Dec 8, 2026 post describes 38 product candidates and argues PPC can erase apparent margin.
- Dec 13–16 discussion about realistic product launch timeline, fees, PPC and price erosion before inventory arrives.
- October discussion of returns, unsellable stock, refund administration and reimbursement as hidden per-unit costs.

These are anecdotal community posts, not representative survey evidence.
Sources:
- https://www.reddit.com/r/AmazonFBA/comments/1yfz0e0/what_net_margins_do_your_products_actually_make/
- https://www.reddit.com/r/AmazonFBA/comments/1yjyj9o/expectations/
- https://www.reddit.com/r/AmazonFBA/comments/1wzgmep/whats_your_real_net_margin_after_ppc_and_amazon/

## The actual job-to-be-done
- Are these listings actually the same product?
- Is the supplier quote comparable after MOQ, shipping and packaging?
- What is contribution margin after fees, ads and returns?
- How sensitive is profit to price drops, CPC rises and slower sell-through?
- What changed since I last reviewed this opportunity?

## Ranked additions
Scores are strategic estimates, not measured score gains. 0–5 each.

| Rank | Addition | Usefulness | Interface fit | Polish | Monid value | Vote appeal | /25 | Decision |
|---:|---|---:|---:|---:|---:|---:|---:|---|
| 1 | Landed Cost + Downside Simulator | 5 | 5 | 5 | 3 | 4 | 22 | Core |
| 2 | Exact Product / Variant / Pack Match | 5 | 5 | 4 | 4 | 4 | 22 | Core |
| 3 | Daily Opportunity Watchlist (P12 candidate) | 5 | 4 | 4 | 5 | 4 | 22 | After stable IDs/snapshots |
| 4 | Evidence + Freshness Ledger | 4 | 5 | 5 | 5 | 4 | 23 | Cross-cutting foundation |
| 5 | Evidence-bound Creative Brief | 3 | 4 | 4 | 4 | 5 | 20 | Secondary |

## A. Landed cost + downside simulator
Inputs: supplier unit cost, MOQ/order quantity, prep/packaging, origin/destination, freight/insurance, duty/tax, marketplace fees, ad cost per conversion/ACOS, return allowance, FX rate+timestamp, price erosion.
Outputs: landed cost/unit, contribution profit/unit, margin %, break-even price, base/upside/downside, sensitivity graph.
Every input must be labelled user-provided, source-derived or estimated. Do not represent estimates as live verified costs.

Generic calculation:
`landedUnitCost = supplierUnitCost + freightPerUnit + dutyPerUnit + prepPerUnit + otherCostPerUnit`
`contributionProfit = sellingPrice - landedUnitCost - marketplaceFeesPerUnit - adCostPerUnit - expectedReturnCostPerUnit`
`marginPct = 100 * contributionProfit / sellingPrice` (only if sellingPrice > 0).
This is not a complete marketplace-specific fee calculator.

## B. Product identity/pack normalization
Fields: brand, model, ASIN/GTIN, variant, size, pack count, unit count, bundle contents, condition, region, currency, listing URL.
Match labels:
- Exact: identifiers and critical attributes agree.
- Strong: identifier absent but brand/model/variant/pack agree.
- Possible: title/image similarity only.
- Not comparable: pack/variant/condition/market mismatch or insufficient evidence.
Only Exact/Strong may enter arbitrage calculations.

## C. P12 watchlist candidate
Bring back if original P12 wording matches and is not duplicate. Daily diff should show:
- old/current marketplace price
- old/current supplier quote
- demand signal changes
- margin delta
- freshness and source
- reason and next action
No-data and stale-data must not be shown as “no change.”

## D. Evidence ledger
Each fact: provider, endpoint, source URL, fetched_at, source_updated_at, run ID, request ID, provider HTTP status, billed cost, normalized field, confidence, match rationale and raw hash.
Statuses: Live, Cached, Stale, Unavailable, Unverified.

## E. Creative brief
Only after opportunity selected. Generate audience, market, factual product attributes, allowed claims, claims to avoid, ad hooks, CTA and format. Never generate fake reviews/testimonials, false scarcity or unsupported performance claims.

## Do not build yet
Global marketplace coverage; automated supplier purchasing; auto-posting ads or spending money; title-only arbitrage; guaranteed profit claims; three creative providers at once without verified schemas and runs.
