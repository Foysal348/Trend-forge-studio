# Monid Integration Spec — Safe, verifiable implementation

**Snapshot date:** 18 Dec 2026  
**Primary docs:** https://docs.monid.ai/api/overview.html, `/api/discover.html`, `/api/inspect.html`, `/api/run.html`, https://monid.ai/llms.txt

## 1. Verified API surface

Base URL: `https://api.monid.ai`  
Auth: `Authorization: Bearer <MONID_API_KEY>`  
Content type: `application/json`

| Method | Path | Purpose | Verified |
|---|---|---|---|
| POST | `/v1/discover` | Natural-language search for data endpoints | Yes, official docs |
| POST | `/v1/inspect` | Endpoint schema, price, docs and usage | Yes, official docs |
| POST | `/v1/run` | Execute endpoint with structured input | Yes, official docs |
| GET | `/v1/runs` | List runs | Yes, API overview |
| GET | `/v1/runs/:runId` | Poll run and retrieve result | Yes, official docs |
| GET | `/v1/wallet/balance` | Wallet balance | Yes, API overview |

## 2. Mandatory lifecycle

```text
User intent
  -> POST /v1/discover
  -> rank candidate endpoints (relevance, source quality, price, latency)
  -> POST /v1/inspect for each selected candidate
  -> validate input against returned inputSchema
  -> show/record estimated price and purpose
  -> POST /v1/run
       -> HTTP 200: synchronous result
       -> HTTP 202: persist runId and poll GET /v1/runs/:runId
  -> inspect BOTH run.status AND providerResponse.httpStatus
  -> normalize result + provenance + billing
  -> render OpenUI screen
```

Never skip Inspect for a new or changed endpoint. Never assume async/sync based only on provider name; use response semantics.

## 3. Exact documented endpoint examples

| Provider | Exact endpoint | Evidence | Status interpretation |
|---|---|---|---|
| `apify` | `/apidojo/tweet-scraper` | Official Inspect/Run docs example | Documentation example only; runtime availability not tested |
| `apify` | `/damilo/google-maps-scraper` | Official CLI Inspect/Run docs example | Documentation example only; runtime availability not tested |

All other specific provider paths for SignalDesk, TrustLens and OpportunityOS are `NOT VERIFIED` in this research. Use Discover and Inspect at runtime; do not hardcode guesses.

## 4. Discovery query suggestions

### SignalDesk
- “web search and grounded news about current incidents in a specified city/region, including publication timestamps and source URLs”
- “public social posts about a specified event or region, with timestamps and URLs”
- “current weather and forecast for a specified latitude/longitude or city”
- “map place and business listings for a specified geographic area”
- “extract structured information from official emergency, municipal or utility webpages”

### TrustLens
- “search public web evidence for a business website and company identity”
- “extract claims, contact details and legal/business identity from a public website”
- “verify public business email/phone contact deliverability where legally permitted”
- “search public social posts and reviews mentioning a business/domain”

### OpportunityOS
- “search current job postings in a specified role, region and seniority with official source URL and deadline”
- “find PhD positions, scholarships and funded fellowships in a specified research field and country”
- “extract application requirements, eligibility, funding and deadlines from official opportunity pages”
- “enrich public company/institution information for an opportunity”

These are natural-language discovery queries, not assertions that a particular provider endpoint exists.

## 5. Suggested server-side adapter interface

```ts
export type MonidEndpointCandidate = {
  provider: string;
  endpoint: string;
  description: string;
  price?: { type: string; amount: number; currency: string };
};

export type MonidInspection = {
  provider: string;
  endpoint: string;
  inputSchema: Record<string, unknown> | null;
  price: Record<string, unknown>;
  docUrl?: string | null;
};

export type MonidExecution = {
  runId: string;
  status: "RUNNING" | "COMPLETED" | "FAILED" | string;
  output?: unknown;
  providerResponse?: { httpStatus?: number; error?: unknown };
  price?: unknown;
  billing?: unknown;
};

export interface MonidGateway {
  discover(query: string, limit?: number): Promise<MonidEndpointCandidate[]>;
  inspect(provider: string, endpoint: string): Promise<MonidInspection>;
  run(provider: string, endpoint: string, input: Record<string, unknown>): Promise<MonidExecution>;
  getRun(runId: string): Promise<MonidExecution>;
}
```

This is an application-side interface proposal, not Monid's generated SDK type definition.

## 6. Error and status rules

- `status=FAILED`: Monid execution/infrastructure failure; show retryable system error if appropriate.
- `status=COMPLETED` + `providerResponse.httpStatus` 2xx: provider success, still validate payload.
- `status=COMPLETED` + provider HTTP 4xx/5xx: provider-level failure/no match/rate limit/etc.; do not render as success.
- `202 Accepted`: show queued/running state, retain `runId`, poll with exponential backoff and timeout.
- Handle `402` insufficient wallet balance explicitly.
- Log request IDs and run IDs; never log API keys or unnecessary personal data.

## 7. Security, UX and cost

- Monid API key stays on server; never send to browser or include in OpenUI Lang.
- Put a budget guard before paid tool calls; show provider, endpoint, purpose and inspected price.
- Cache results by normalized query, region/entity and freshness window.
- Deduplicate endpoint calls across concurrent requests.
- Persist billing and provider response metadata for transparent Monid demo.
- Apply rate limits and per-user/workspace budgets.
- Use an allowlist of tools per workflow; model does not get unrestricted paid tool access.
- Validate `inputSchema` server-side before run.
- Avoid passing secrets or sensitive personal data into broad discovery queries.
- Keep data source URL, source timestamp, retrieval timestamp and provider call ID in normalized records.

## 8. Monid demo instrumentation

The Best Use of Monid video should visibly show:

1. Actual Discover request/query.
2. Candidate provider and endpoint selected.
3. Inspect result with schema and price.
4. Actual Run request and returned run ID/status.
5. Result from the provider (or honest provider failure state).
6. Rendered UI that uses this result.
7. Wallet/cost ledger or recorded billing details where available.

A static screenshot of code is not enough to prove meaningful Monid usage. Never fake a provider response.

## 9. Read vs write boundary

Monid's official llms.txt says: “Monid is focused on reading and fetching data, not app actions.”

Therefore:
- Monid retrieves evidence/data.
- The application stores watchlists, tasks and user state in its own backend.
- External SaaS mutations (email send, Slack post, calendar create, CRM update, etc.) require a separate integration with explicit user authorization and confirmation.
- Do not imply Monid can write to arbitrary SaaS apps.
