# Source Register — Burn The Chat Research

**Research snapshot:** 18 December 2026. Dates below distinguish source publication/opened date from access/verification date. Quotes are short excerpts copied from the cited source. Always reopen pages before relying on current status.

## 1. OpenUI direct evidence (L1)

### 1.1 OpenUI integrations catalogue
- URL: https://www.openui.com/docs/integrations
- Type: Official documentation
- Date: Accessed 18 Dec 2026
- Quote: “Examples and libraries that connect OpenUI to the frameworks and tools you already use.”
- Observed entries include LangGraph Platform, Google ADK, Vercel AI SDK, Mastra, Agno, assistant-ui, Volcengine ChatKit, channels, SwiftUI, Jetpack Compose, Angular, Lynx, React Native, Vue and Svelte.
- Implication: Generic agent-framework/rendering integration is already broad; seek vertical application whitespace.

### 1.2 OpenUI issue #1100 — CopilotKit adapter
- URL: https://github.com/thesysdev/openui/issues/1100
- Opened: 30 Aug 2026
- Verified snapshot: 18 Dec 2026
- Status observed: Open; linked PR #1102 displayed Open in page snapshot.
- Quote: “There is no first-party OpenUI adapter for rendering streamed OpenUI Lang inside CopilotKit tool calls.”
- Quote: “restore submitted form state themselves.”
- Scope: specifically CopilotKit-owned host shell + OpenUI tool-call rendering; not proof that OpenUI has no other integrations.

### 1.3 OpenUI issue #1867 — dynamic prompt routing
- URL: https://github.com/thesysdev/openui/issues/1867
- Opened: 8 Dec 2026 (from direct page extraction)
- Status observed in prior page extraction: Backlog; recheck live before use.
- Quote: “28,804 chars / 7,075 cl100k_base tokens” (contributor measurement for their stated library/version setup).
- Quote: “multi-turn, stateful, KV-cache-safe routing”.
- Scope: contributor’s benchmark and proposal, not a universal benchmark for every OpenUI application.

### 1.4 OpenUI issue #1995 — Timer statement
- URL: https://github.com/thesysdev/openui/issues/1995
- Opened: 16 Dec 2026
- Verified snapshot: 18 Dec 2026
- Status observed: Backlog
- Quote: “A generated UI can't react to time passing.”
- Workaround explicitly described: “A timer in the host app that sets a `$variable`.”
- Implication: app-owned timers can be used; do not wait for language feature.

### 1.5 OpenUI Application track requirements
- URL: https://www.burnthechat.com/leaderboard/
- Type: Official buildathon page
- Accessed: 18 Dec 2026
- Quote: “A real app that answers with interfaces, one people would open again tomorrow.”
- Quote: “You tap and click through it, not just type.”
- Judging: Usefulness, Interface fit, Polish; 1–5 each, equal weight.

## 2. Monid direct evidence (L1)

### 2.1 Monid llms.txt
- URL: https://monid.ai/llms.txt
- Type: Official LLM-facing documentation
- Accessed: 18 Dec 2026
- Quote: “4,500+ tools, one key, one balance” (vendor-stated catalog claim; not independently counted in this research).
- Quote: “agents are meant to discover tools at runtime rather than hardcode them.”
- Quote: “Monid is focused on reading and fetching data, not app actions.”
- Documented capability families include web search, scraping, browser automation, people/company enrichment, contact verification, social data, maps/places, jobs, finance, weather, voice and generative AI.
- Important: provider/category claims do not verify every specific endpoint’s current availability, schema or price.

### 2.2 Monid API overview
- URL: https://docs.monid.ai/api/overview.html
- Type: Official API docs
- Accessed: 18 Dec 2026
- Quote: “The Monid HTTP API lets you discover, inspect, and run data endpoints programmatically.”
- Verified base URL: `https://api.monid.ai`
- Verified paths: `POST /v1/discover`, `POST /v1/inspect`, `POST /v1/run`, `GET /v1/runs`, `GET /v1/runs/:runId`, `GET /v1/wallet/balance`.
- Auth: Bearer API key.
- Error codes include 400, 401, 402, 403, 404, 408, 500.

### 2.3 Monid Discover
- URL: https://docs.monid.ai/api/discover.html
- Accessed: 18 Dec 2026
- Quote: “Search for data endpoints using natural language.”
- Input: query, optional limit (1–20, default 5).
- Response includes provider, endpoint, description and price.

### 2.4 Monid Inspect
- URL: https://docs.monid.ai/api/inspect.html
- Accessed: 18 Dec 2026
- Quote: “including its input schema, pricing, and documentation.”
- Request fields: provider, endpoint.
- Response includes `inputSchema`, `price`, `docUrl`, notes and usage examples.

### 2.5 Monid Run
- URL: https://docs.monid.ai/api/run.html
- Accessed: 18 Dec 2026
- Quote: “For others (e.g. Apify), the server will return 202 with a run ID”
- Exact docs example: `provider="apify"`, `endpoint="/apidojo/tweet-scraper"`.
- Quote: “There are two independent indicators” (run lifecycle `status` and provider HTTP status).
- Async result: poll `GET /v1/runs/:runId`.
- Important: `COMPLETED` does not prove provider returned HTTP 2xx.

### 2.6 Monid CLI docs
- Discover: https://docs.monid.ai/cli/discover.html
- Inspect: https://docs.monid.ai/cli/inspect.html
- Run: https://docs.monid.ai/cli/run.html
- Accessed: 18 Dec 2026
- Exact example endpoint also shown: `/damilo/google-maps-scraper` in CLI inspect/run docs. This is a documentation example, not a live execution test or guarantee of current catalog presence.

### 2.7 Monid OpenAPI
- URL: https://monid.ai/openapi.json
- Accessed: 18 Dec 2026
- Use: authoritative contract/schema discovery for REST paths and auth. Do not copy undocumented endpoint assumptions into code.

## 3. Buildathon timing and prize mechanics (L1)

- URL: https://www.burnthechat.com/leaderboard/
- Accessed: 18 Dec 2026
- Submission deadline: “Dec 20, 11:59 PM PT.”
- Voting deadline: “Dec 21, 11:59 PM PT.”
- Winners: “Dec 22.”
- Monid bonus: “$1,500 cash” and entrants must “show it in your demo.”
- Hottest Build: “most valid upvotes” when voting closes; one vote per person per build; fake votes can disqualify.
- Credits: “first 150 people to ship an accepted build each get $100 in OpenUI Cloud credits.”
- Time conversion: PT in December is UTC−8; Bangladesh is UTC+6; submission deadline = 21 Dec 2026 1:59 PM Bangladesh time. Reconfirm immediately before submission.

## 4. Competitive/category references (L2)

### CopilotKit
- https://github.com/CopilotKit/CopilotKit
- https://www.copilotkit.ai/docs/generative-ui.pdf
- https://docs.showcase.copilotkit.ai/claude-sdk-python/concepts/architecture
- Search result excerpt (GitHub, accessed 18 Dec 2026): “Shared state” and “Human-in-the-loop” are listed capabilities.
- Use only as same-category context; do not claim every feature is available in every deployment tier.

### Vercel AI SDK
- https://sdk.vercel.ai/
- Use as a category reference for streamed tool-driven AI application patterns; no specific unresolved issue is asserted in this report.

### A2UI
- https://github.com/google/A2UI
- Use as a declarative UI protocol/category reference; do not infer adoption or feature parity without checking current docs.

### MCP Apps / MCP-UI
- https://modelcontextprotocol.io/
- https://mcpui.dev/
- Use as tool-associated UI category references; not direct evidence of OpenUI/Monid issue status.

### Composio
- https://composio.dev/
- Use as action integration category reference. Monid itself distinguishes data retrieval from SaaS writes.

## 5. Competitive leaderboard status — not verified

- URL: https://www.burnthechat.com/leaderboard/
- Accessed: 18 Dec 2026
- Current web snapshot displayed “Couldn’t load the leaderboard” / “The leaderboard opens soon” despite showing track/rule content.
- Earlier cached scrape exposed a set of rank/name rows, but full project descriptions and demos were not available reliably.
- Therefore exact project concepts, saturation and “already taken” status are **not verified**. Manually inspect submissions, repos and public tagged posts before choosing final branding.

## 6. Social-source limitation

Public X/LinkedIn/Discord coverage for `@openuidev` and `#BurnTheChat` was not exhaustive in this research session. Do not state that all social posts have been searched. Treat social competition mapping as an outstanding verification task.
