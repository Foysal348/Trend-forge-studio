# 02 — OpenUI and Monid technical audit
Research date: 18 December 2026.

## OpenUI integration premise
Official integrations page lists multiple framework/agent integrations. Do not claim OpenUI lacks agent-framework integration in general. Source: https://www.openui.com/docs/integrations [L1]

## Recent OpenUI issues relevant to TrendForge
Point-in-time issue titles/statuses were surfaced in the public issue index; recheck exact status and pinned package version before release.

| Issue | Reported problem | TrendForge impact | Action |
|---|---|---|---|
| #1972 | DatePicker form trigger is a div with click only; keyboard cannot reach/open it in react-ui 0.20.5. | Watchlist date filters inaccessible. | Accessible custom trigger or avoid until fixed; Tab/Enter/Space/screen-reader test. |
| #1970 | ScatterChart extremes render at plot edges without domain padding. | Price spread points/labels may collide. | Add domain padding; test outliers. |
| #1968 | MarkdownRenderer GFM tables/strikethrough/bare links render raw. | Evidence panels look broken. | Structured UI for evidence tables; test Markdown separately. |
| #1962 | Inline citations can delete text when source index is absent/invalid. | Evidence sentence can disappear. | Structured source objects; never rely on inline citations alone. |
| #1955 | Persistent component render errors can be lost when stream ends unchanged. | Silent blank component after streaming. | Host-side error state; test after stream settles. |
| #1978 | Apostrophe/open bracket in model note may wipe whole reply without error. | User niche text can break output. | Escape/quote user text; error boundary and regression tests. |
| #1981 | LangGraph event streaming protocol v2 retirement issue. | Adapter compatibility risk if using @openuidev/langchain. | Verify adapter and protocol version. |
| #1989 | Stable item IDs requested for @Each dynamic lists. | Reordering may attach state to wrong product. | Stable IDs, not array indices. |
| #1995 | Built-in Timer statement requested; generated UI cannot react to time passing. | Freshness/countdown state cannot rely on DSL alone. | Host timer/clock derives time-sensitive state. |
| #1980 | Unresolved/cyclic references can expand shared statements and cause exponential parse/heap growth. | Malformed output may stall/crash. | Bound response size, ref depth, node count and parse time; reject cycles. |

Issue index: https://github.com/thesysdev/openui/issues [L1]
Specific links: `/issues/1972`, `/issues/1970`, `/issues/1968`, `/issues/1962`, `/issues/1955`, `/issues/1978`, `/issues/1981`, `/issues/1989`, `/issues/1995`, `/issues/1980`.

## Monid documented API
Official docs list:
- POST `/v1/discover`
- POST `/v1/inspect`
- POST `/v1/run`
- GET `/v1/runs`
- GET `/v1/runs/:runId`
- GET `/v1/wallet/balance`
Base URL: `https://api.monid.ai`. API key uses Bearer auth. Errors include 400, 401, 402, 403, 404, 408, 500; request tracing uses `x-request-id`. [L1]

Sources:
- https://docs.monid.ai/api/overview.html
- https://docs.monid.ai/api/discover.html
- https://docs.monid.ai/api/inspect.html
- https://docs.monid.ai/api/run.html

### Lifecycle vs provider result
`status: COMPLETED` means the provider was called and responded. `providerResponse.httpStatus` separately indicates whether provider returned 2xx, 404, 429, 500, etc. A completed run with provider HTTP 404 is not a successful data fetch. Check both. [L1]

### Async runs
Some providers return HTTP 202 and a `runId`; poll `GET /v1/runs/:runId`. Docs state most runs complete within 1–120 seconds. Persist run ID before returning to UI. A browser timeout must not trigger blind duplicate paid run. [L1]

## Runtime endpoint workflow
1. Discover based on user task.
2. Filter by task, region, fields, health and price.
3. Inspect exact endpoint and use returned schema as source of truth.
4. Reject undeclared input keys.
5. Show estimated price and spend cap before paid run.
6. Persist run ID/request ID and poll async runs.
7. Check lifecycle status AND provider HTTP status.
8. Normalize output and validate result count.
9. Persist cost receipt, source timestamp, raw hash and errors.

Do not expose API keys in browser. Do not guess endpoint inputs. Do not retry a possibly running job blindly.

## Monid repository/vendor claims
Current public README describes 2,000+ tools across 72+ providers and says endpoint selection is dynamic, with pricing and observed p50/p95 latency available in discovery. This is a vendor-maintained repository claim, not an independent count/measurement. Source: https://github.com/monid-ai/monid [L1]

## Important free social API finding
Monid's first-party landing page advertises free Reddit, TikTok and YouTube endpoints, including:
- `/free/reddit/search`, `/free/reddit/subreddit-posts`, `/free/reddit/post`, `/free/reddit/comments`
- `/free/tiktok/search`, `/free/tiktok/profile`, `/free/tiktok/videos`, `/free/tiktok/video`, `/free/tiktok/comments`, `/free/tiktok/transcript`
- `/free/youtube/search`, `/free/youtube/video`, `/free/youtube/transcript`, `/free/youtube/comments`, `/free/youtube/channel`, `/free/youtube/channel-videos`

The page advertises $0 and limits of 50 calls/hour and 200/day across free Reddit/TikTok/YouTube, and 300 calls/day across all free tools. Treat as promotional first-party evidence; recheck exact limits, schema, health and availability via Discover/Inspect. Source: https://monid.ai/lp/free-social-api [L1]

## Architecture
OpenUI client → application backend → Monid orchestration → normalized evidence store → deterministic margin engine → OpenUI screens. LLM is for intent parsing/synthesis/creative brief, not arithmetic truth.
