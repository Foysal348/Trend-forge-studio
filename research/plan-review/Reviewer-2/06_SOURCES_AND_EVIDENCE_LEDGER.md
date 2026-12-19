# 06 — Sources & Evidence Ledger
Access date: 18 December 2026. L1 = official primary source directly inspected; L3 = inference.

| Source | What it supports | Level | Limitation |
|---|---|---|---|
| https://www.burnthechat.com/leaderboard/ | Application rubric, demo requirement, prizes, leaderboard loading state | L1 | Page showed reconnect/error; no votes |
| https://www.burnthechat.com/rules/ | Deadline, public post, voting rules, Monid award | L1 | Verify schedule again before submit |
| https://www.openui.com/docs/openui-lang/interactivity | Actions, form state, @Run, @Set, @Reset | L1 | Docs do not prove app implementation |
| https://github.com/thesysdev/openui/pulls | Recent PR titles/dates #2013 to #1971 | L1 | PR listing does not establish merged/deployed state |
| https://github.com/monid-ai/monid | Connector architecture, metering, discover and latency claims | L1 | Repo is not hosted API SLA |
| https://github.com/monid-ai/monid/blob/main/AGENT.md | Connector schemas, lifecycle, metering and test workflow | L1 | Repo instructions may be ahead of hosted deployment |
| https://docs.monid.ai/api/overview.html | Base URL, auth, API routes and error codes | L1 | Docs crawled months earlier; verify at deployment |
| https://docs.monid.ai/api/run.html | Sync 200 vs async 202, run ID polling, provider status | L1 | Provider behavior varies |
| https://docs.monid.ai/api/runs.html | status, providerResponse, price, cost, timestamps | L1 | Example values illustrative |
| https://docs.monid.ai/guide/pricing.html | PER_CALL/PER_RESULT and actual run cost distinction | L1 | Example prices illustrative |
| https://api.monid.ai/public/v1/endpoints?q=amazon&limit=20 | Requested registry query | Not accessible | Browser tool could not open API URL |
| https://api.monid.ai/public/v1/endpoints?q=tiktok&limit=20 | Requested registry query | Not accessible | Same |
| https://api.monid.ai/public/v1/endpoints?q=1688&limit=20 | Requested registry query | Not accessible | Same |
| https://api.monid.ai/public/v1/endpoints?q=reddit&limit=20 | Requested registry query | Not accessible | Same |
| https://github.com/monid-ai/monid/issues | Monid issues | Not verified | Could not open page |
| https://github.com/monid-ai/monid/pulls | Monid PRs | Not verified | Could not open page |
| https://www.reddit.com/r/FulfillmentByAmazon/comments/1tuth3i/has_anyone_else_noticed_that_by_the_time_a/ | Anecdotal seller signal about timing | L1 post; generalization L3 | Not representative survey |

## Verified official facts
Burn The Chat: submission closes Dec 20 2026 11:59 PM PT; voting closes Dec 21 11:59 PM PT; winners Dec 22. Application judging is usefulness, interface fit and polish. Demo video required; live link optional. Best Use of Monid is $1,500 and should be selected/shown in demo. Hottest Build is most valid upvotes; one vote per person per build; fake votes disqualify.

Bangladesh UTC+6 and December Pacific Standard Time UTC−8: submission deadline converts to Dec 21 2026 13:59 Bangladesh time.

Monid API: base `https://api.monid.ai`, Bearer auth; POST `/v1/discover`, `/v1/inspect`, `/v1/run`; GET `/v1/runs`, `/v1/runs/:runId`, `/v1/wallet/balance`. Async run may return 202 and runId. Inspect `providerResponse.httpStatus`. Run summaries include `price` and `cost`. Pricing models include PER_CALL and PER_RESULT.

## Claims intentionally not made
No current endpoint IDs/prices/p50/p95/health for TrendForge sources; no proof of selected MiniMax/ElevenLabs/HeyGen artifacts; no current competitor votes/ranks; no P1–P45 reconciliation; no claim that PRs merged unless verified.
