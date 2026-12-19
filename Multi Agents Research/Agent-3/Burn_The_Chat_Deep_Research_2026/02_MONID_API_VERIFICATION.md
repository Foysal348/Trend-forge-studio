# Monid API verification and implementation notes
**Snapshot date:** 18 December 2026

## 1. Verified HTTP API surface

Base URL: `https://api.monid.ai`

All `/v1/*` endpoints use Bearer authentication:
`Authorization: Bearer <api-key>`

| Method | Exact path | Verification |
|---|---|---|
| POST | `/v1/discover` | Official API docs |
| POST | `/v1/inspect` | Official API docs |
| POST | `/v1/run` | Official API docs |
| GET | `/v1/runs` | Official API docs |
| GET | `/v1/runs/:runId` | Official API docs |
| GET | `/v1/wallet/balance` | Official API overview |

Source: https://docs.monid.ai/api/overview.html

## 2. Discover contract

`POST /v1/discover`

Required body:
```json
{
  "query": "public Reddit discussions about developer pain points",
  "limit": 5
}
```
`query` is required. `limit` is optional, 1–20, default 5.

Response includes:
- `provider`
- `providerName`
- `endpoint`
- `description`
- `price.type`
- `price.amount`
- `price.currency`

Source: https://docs.monid.ai/api/discover.html

## 3. Inspect contract

`POST /v1/inspect`

```json
{
  "provider": "apify",
  "endpoint": "/apidojo/tweet-scraper"
}
```

Response includes:
- `inputSchema`
- `price`
- `docUrl`
- `notes`
- `usage`

Never execute a discovered endpoint before inspecting its schema and price.

Source: https://docs.monid.ai/api/inspect.html

## 4. Run contract

`POST /v1/run`

```json
{
  "provider": "apify",
  "endpoint": "/apidojo/tweet-scraper",
  "input": {
    "searchTerms": ["AI"],
    "maxItems": 10
  }
}
```

The above is a documented Monid example, not a claim that this is the ideal SignalOS endpoint.

Some providers return synchronously. Others return HTTP 202 and a `runId`, which must be polled using `GET /v1/runs/:runId`.

Source: https://docs.monid.ai/api/run.html

## 5. Run states and operational UX

The run list documentation exposes states:
- `READY`
- `RUNNING`
- `COMPLETED`
- `FAILED`

It also returns provider response metadata, price, actual cost and timestamps.

Source: https://docs.monid.ai/api/runs.html

Recommended UI states:
- Queued
- Running
- Completed
- Failed
- Timed out
- Blocked by insufficient balance
- Provider returned an error
- Partial result

Do not show “success” simply because a request was accepted. A 202 is accepted/queued, not completed.

## 6. Error handling

Official API overview lists:
- 400 invalid input
- 401 missing/invalid API key
- 402 insufficient wallet balance
- 403 workspace issue
- 404 not found
- 408 timeout
- 500 internal error

Source: https://docs.monid.ai/api/overview.html

Suggested recovery:
- 400: validate input; do not blindly retry.
- 401/403: stop and show configuration/auth problem.
- 402: show balance/budget issue and require user action.
- 404: rediscover/inspect endpoint.
- 408: inspect run state before retry to avoid duplicate spend.
- 500: bounded retry with exponential backoff and idempotency strategy where supported.

## 7. Pricing controls

Monid documents per-call and per-result pricing. Prices appear in discovery/inspection responses. Source: https://docs.monid.ai/guide/pricing.html

Implement:
- User-defined per-mission budget.
- Pre-run cost preview.
- Maximum result count.
- Maximum provider calls.
- Require approval above threshold.
- Record actual cost from run result.
- Stop when budget depleted.
- Show cost per evidence item / mission.

## 8. Security and authorization

- Keep Monid API key server-side only.
- Never put secret keys in OpenUI Lang output or browser code.
- Use a backend tool proxy.
- Validate `provider`, `endpoint` and `input` against inspected schema.
- Treat provider output as untrusted content.
- Sanitize external HTML/Markdown and links.
- Do not assume a data provider grants user-account permissions.
- For actions on user accounts, use the provider's explicit OAuth or user authorization flow and require confirmation.

Monid docs also expose an OAuth setup for applications: https://docs.monid.ai/guide/quickstart-oauth.html (verify exact current URL before use).

## 9. Runtime endpoint discovery strategy

For each SignalOS mission, discover categories separately:
1. Reddit public search
2. Hacker News search
3. Web search/research
4. GitHub issue/repository search
5. X/Twitter public search (only if provider coverage, terms and cost are acceptable)

Then:
1. Discover candidates.
2. Rank by task relevance, price, latency/health where available.
3. Inspect selected endpoints.
4. Validate schema and terms.
5. Run bounded requests.
6. Poll asynchronous runs.
7. Normalize results into a canonical evidence schema.
8. Deduplicate.
9. Store original source URL, author/platform/date/excerpt and retrieval metadata.
10. Mark every AI-generated inference separately from observed source text.

Do not hardcode endpoint paths unless they have been reverified in the live Monid catalog and inspected at runtime.

## 10. What “Best Use of Monid” should visibly show

A strong demo overlay should show:
- Monid API call in progress.
- Search query.
- Provider chosen.
- Endpoint path.
- Price shown before execution.
- Run ID/status.
- Result count.
- Actual cost.
- How the result changes the UI.

Do not use a static fake “Monid connected” badge.
