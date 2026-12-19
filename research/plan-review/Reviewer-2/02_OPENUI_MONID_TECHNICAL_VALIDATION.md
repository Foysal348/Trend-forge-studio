# 02 — OpenUI & Monid Technical Validation
**Access date:** 18 December 2026. Public docs/repository listings inspected; no authenticated Monid run was executed.

## OpenUI recent PR listing
Current search result surfaced these PR titles/dates:
- #2013 (Dec 17): SDK field names in cloud hooks / dashboards.tools copy.
- #2012 (Dec 17): docs update.
- #2010 (Dec 17): nullable required prop when schema allows null.
- #2009 (Dec 17): declined dashboard rendered as refusal, not error.
- #2008 (Dec 17): MarkDownRenderer link/inline-code node handling.
- #2007 (Dec 17): send library in OpenUI request field.
- #2005/#2004/#2002 (Dec 17): prompt/template/docs and language signature changes.
- #1999 (Dec 16): LangChain stream relay migration to runs/stream.
- #1998 (Dec 16): preserve unresolved inline citation markers.
- #1997 (Dec 16): assistant-ui real error handling/dashboard best practices.
- #1991 (Dec 16): model notes swallowing subsequent statements.
- #1990 (Dec 16): unresolved/cyclic reference handling.
- #1983 (Dec 15): union-typed scalar array validation.
- #1979 (Dec 15): GFM Markdown rendering.
- #1973 (Dec 15): accessible DatePicker trigger.
- #1971 (Dec 15): scatter chart domain padding.

These are PR list entries, not proof they merged or shipped. Pin the exact package version and test.

### TrendForge implications
- Use structured table components, not Markdown tables, for critical arbitrage data.
- Test malformed/truncated streaming and recoverable error state.
- Bound generated response size/depth; avoid cyclic references.
- Test refusal and partial-response handling.
- Pin OpenUI package version/commit.
- Use deterministic local/backend calculations for sliders.

Official OpenUI interactivity docs describe `onAction`, `ContinueConversation`, `OpenUrl`, `@Run(ref)`, `@Set` and `@Reset`. `@Run(ref)` executes a Mutation or re-fetches a Query. This supports interaction without an LLM call for each local slider movement.
Source: https://www.openui.com/docs/openui-lang/interactivity

## Monid verified API contract
Base URL `https://api.monid.ai`; Bearer API key. Official routes:
- POST `/v1/discover`
- POST `/v1/inspect`
- POST `/v1/run`
- GET `/v1/runs`
- GET `/v1/runs/:runId`
- GET `/v1/wallet/balance`

Source: https://docs.monid.ai/api/overview.html

### Async behavior
`POST /v1/run` may return sync result or HTTP 202 with run ID. Poll `/v1/runs/:runId`. For sync 200, inspect `providerResponse.httpStatus` for provider errors. `GET /v1/runs` documents `status`, `providerResponse`, `price`, `cost`, and timestamps.
Sources: https://docs.monid.ai/api/run.html ; https://docs.monid.ai/api/runs.html

### Required state machine
`REQUESTED → SUBMITTED → (SYNC_RESPONSE → VALIDATE_PROVIDER_STATUS → SUCCEEDED|PROVIDER_ERROR) OR (ASYNC_ACCEPTED → PERSIST_RUN_ID → POLLING → SUCCEEDED|PROVIDER_ERROR|FAILED|UNKNOWN_PENDING)`

Never interpret lifecycle `COMPLETED` alone as provider success.

### Persist per call
Internal request ID; Monid run ID; provider; endpoint; sanitized input hash; request/start/completion timestamps; lifecycle status; provider HTTP status; provider error; price model; actual cost; item count; response schema version; cache key/hit; freshness.

### Pricing
Docs distinguish `PER_CALL` and `PER_RESULT` pricing, with optional flat fee. Price appears in discover/inspect/run; actual charged cost appears in run result. Keep `price` and `cost` separate.
Source: https://docs.monid.ai/guide/pricing.html

### Media
The previous review surfaced Monid issue #170 and PR #406 for binary/multipart/media artifact handling, but this pass could not re-open the PR status. Therefore MiniMax/ElevenLabs/HeyGen are not validated. Test MIME type, artifact storage, expiry, retrieval, playback/download and billing. Hide voice/video until verified.

## Release checklist
- [ ] OpenUI package version/commit pinned.
- [ ] Malformed stream, refusal and partial stream tests.
- [ ] Structured comparison table tested.
- [ ] Monid key server-side only.
- [ ] 200 sync response with provider error tested.
- [ ] 202 run ID persisted before polling.
- [ ] Completed lifecycle with provider 4xx tested.
- [ ] Failed run and timeout tested.
- [ ] Price vs actual cost tested.
- [ ] Per-call and per-result billing tested.
- [ ] 402 low-wallet fallback tested.
- [ ] Invalid payload cannot become empty success.
- [ ] Cache freshness visible.
- [ ] Media artifact playable if enabled.
