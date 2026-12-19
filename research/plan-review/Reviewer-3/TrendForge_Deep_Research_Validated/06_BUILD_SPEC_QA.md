# 06 — Build spec and acceptance tests

## Product journey
Niche → Signals → Candidate → Match → Supplier → Landed Cost → Decision → Watchlist → Creative.

## Architecture
OpenUI client (screens + host state) → backend orchestrator (auth, discover, inspect, validate, run, poll, normalize, cache, matching, margin, snapshots, receipts) → Monid → durable storage.
LLM may parse intent, synthesize evidence and draft creative brief. It must not be the arithmetic truth source. Frontend must never hold Monid key.

## Suggested routes
- `POST /api/opportunities/search`
- `GET /api/opportunities/:id`
- `POST /api/opportunities/:id/refresh`
- `POST /api/matches/evaluate`
- `GET /api/matches/:id`
- `POST /api/margins/calculate`
- `POST /api/watchlist`
- `GET /api/watchlist`
- `GET /api/watchlist/:id/changes`
- `POST /api/creative/brief`
- `GET /api/runs/:id`
- `GET /api/cost-ledger`

## Canonical types
```ts
type SourceRecord = {
 id: string; provider: string; endpoint: string; sourceUrl?: string;
 fetchedAt: string; sourceUpdatedAt?: string; runId: string;
 requestId?: string; providerHttpStatus?: number; billedUsd?: number;
 freshness: "live"|"cached"|"stale"|"unavailable";
 confidence: number; rawHash: string;
};
type ProductIdentity = {
 brand?: string; model?: string; asin?: string; gtin?: string;
 variant?: string; packCount?: number; unitCount?: number;
 condition?: string; market: string; currency: string;
};
type MatchResult = {
 status: "exact"|"strong"|"possible"|"not_comparable";
 score: number; matchedFields: string[]; mismatchedFields: string[];
 explanation: string; sourceIds: string[];
};
```

## Margin engine
```ts
landedUnitCost = supplierUnitCost + freightPerUnit + dutyPerUnit + prepPerUnit + otherCostPerUnit;
contributionProfit = sellingPrice - landedUnitCost - marketplaceFeesPerUnit - adCostPerUnit - expectedReturnCostPerUnit;
marginPct = sellingPrice > 0 ? 100 * contributionProfit / sellingPrice : null;
```
This is a generic model, not a complete marketplace-specific fee calculator. Label every input as user/source/estimate.

## Run state machine
`CREATED → DISCOVERED → INSPECTED → VALIDATED → RUNNING → COMPLETED → NORMALIZED → PERSISTED`
Terminal alternatives: `PROVIDER_NO_RESULT`, `PROVIDER_ERROR`, `INFRASTRUCTURE_FAILED`, `CANCELLED`, `UNKNOWN_NEEDS_RECOVERY`.

Requirements:
- Persist run ID before returning to client.
- On 202, poll server-side; recover after browser reload.
- Timeout: query run status before retry.
- Check lifecycle AND provider HTTP status.
- Validate output schema/result count.
- Store estimated and actual cost.
- Per-query/session spend cap.
- Deduplicate repeated submissions.
- Keep raw source snapshot immutable.

## Cache key and freshness
Include normalized query, marketplace, market/region, endpoint, schema version, params and time window. Store fetched_at, expires_at, source_updated_at, billed amount, raw hash and stale flag. Never show cached price as Live.

## OpenUI smoke tests
- Chart min/max outliers.
- DatePicker keyboard Tab/Enter/Space.
- Markdown links, GFM table, missing citation.
- Streaming error persists after completion.
- User input with apostrophe, quote, bracket, newline.
- Cyclic/oversized OpenUI Lang rejected.
- Reordered list preserves state by stable ID.
- Host-side timer updates freshness.

## Acceptance tests
Data:
- ASIN/GTIN with variant mismatch cannot be exact.
- 2-pack vs 1-pack normalizes unit price and marks mismatch.
- Currency conversion includes rate+timestamp.
- lifecycle COMPLETED + provider 404 is not successful live data.
- Empty result is not “no demand.”
- Missing source timestamp means freshness unknown.

Margin:
- Golden fixture expected values.
- Zero/negative price and missing cost handled.
- Higher costs/lower price reduce margin.
- Break-even satisfies contribution profit = 0.
- Slider recalculates without LLM call.

Monid:
- Undeclared input rejected.
- Spend cap blocks paid run.
- 202 run ID survives browser reload.
- Timeout doesn't duplicate paid execution.
- Receipt reconciles estimated vs actual.
- Key absent from browser bundle/local storage/logs.

UX:
- Every price has currency and timestamp.
- Stale/unavailable visually distinct.
- Keyboard can complete key workflow.
- Error has recovery action.
- Mobile/desktop do not hide assumptions.

Demo gate:
- One niche yields evidence.
- At least one successful dated Monid run receipt.
- Product match is auditable.
- Margin matches golden fixture.
- Downside changes result.
- Cost/source ledger visible.
- No secret leaked.
- Story fits ~1 minute.
