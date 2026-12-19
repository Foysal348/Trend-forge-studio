# 05 — Source Ledger and Evidence Notes

**As-of date:** 18 December 2026. All sources were inspected on or around this date unless a publication/commit date is shown. Quotes are short excerpts; paraphrased claims are linked to the source.

| ID | Source | Date | Evidence | Short direct quote | Claims supported |
|---|---|---|---|---|---|
| S1 | https://www.burnthechat.com/leaderboard/ | Accessed 18 Dec 2026 | L1 | “Usefulness”, “Interface fit”, “Polish” | Application judging; deadline; voting; prize; submission process |
| S2 | https://www.openui.com/docs/openui-lang/syntax | Accessed 18 Dec 2026 | L1 | “OpenUI Lang is line-oriented” | Syntax, component signatures, root entry point |
| S3 | https://github.com/thesysdev/openui | Accessed 18 Dec 2026 | L1 | “streaming-first language” | OpenUI architecture, renderer and supported runtimes |
| S4 | https://www.openui.com/docs/reliability | Accessed 18 Dec 2026 | L1 | “Find and understand OpenUI generation and rendering errors” | Reliability monitoring and error workflow |
| S5 | https://www.openui.com/docs/autofix | Accessed 18 Dec 2026 | L1 | “Fix invalid OpenUI Lang from any model” | Autofix API, endpoint, constraints and errors |
| S6 | https://www.openui.com/docs/review | Accessed 18 Dec 2026 | L1 | “A valid interface isn't always a helpful one.” | User outcome gap; session/trace/annotation review |
| S7 | https://www.openui.com/docs/production | Accessed 18 Dec 2026 | L1 | “improve your agent in production” | Gateway, Observability, Reliability, Review, Autofix |
| S8 | https://docs.monid.ai/api/overview.html | Accessed 18 Dec 2026 | L1 | “discover, inspect, and run data endpoints” | API base URL, auth, endpoint routes, pagination/errors |
| S9 | https://docs.monid.ai/api/discover.html | Accessed 18 Dec 2026 | L1 | “Search for data endpoints using natural language.” | Discover body and result fields |
| S10 | https://docs.monid.ai/api/inspect.html | Accessed 18 Dec 2026 | L1 | “input schema, pricing, and documentation” | Inspect contract and response fields |
| S11 | https://docs.monid.ai/api/run.html | Accessed 18 Dec 2026 | L1 | “server will return 202 with a run ID” | Sync/async behavior, run polling, provider HTTP status distinction |
| S12 | https://monid.ai/llms.txt | Accessed 18 Dec 2026 | L1 | “focused on reading and fetching data, not app actions.” | Monid data/action boundary; capability categories |
| S13 | https://api.monid.ai/public/v1/endpoints?q=github&limit=20 | Live registry snapshot 18 Dec 2026 | L1 | “Search GitHub Repositories” | GitHub provider/endpoint records and listed prices |
| S14 | https://api.monid.ai/public/v1/endpoints?q=jobs&limit=20 | Live registry snapshot 18 Dec 2026 | L1 | “Search startup jobs” | Wellfound, Litescrape, Web3 Career job endpoint records |
| S15 | https://api.monid.ai/public/v1/endpoints?q=grants&limit=20 | Live registry snapshot 18 Dec 2026 | L1 | `"total":5` (records were irrelevant matches) | No verified grants coverage from this query |
| S16 | https://api.monid.ai/public/v1/endpoints?q=tenders&limit=20 | Live registry snapshot 18 Dec 2026 | L1 | `{"items":[],"total":0}` | No tender endpoint returned for this query at snapshot time |
| S17 | https://api.monid.ai/public/v1/endpoints?q=weather&limit=20 | Live registry snapshot 18 Dec 2026 | L1 | “Get current weather and forecast” | AccuWeather/Weather Underground endpoints and listed prices |
| S18 | https://api.monid.ai/public/v1/endpoints?q=maps&limit=20 | Live registry snapshot 18 Dec 2026 | L1 | “Search Bing Maps” | Maps, local listings and directions records |
| S19 | https://api.monid.ai/public/v1/endpoints?q=reddit&limit=20 | Live registry snapshot 18 Dec 2026 | L1 | “Get a public Reddit post” | Reddit endpoint records; cookbook overlap context |
| S20 | https://github.com/thesysdev/burn-the-chat-cookbook/tree/main/nebius/trip-planner | Commit 9 Dec 2026 | L1 | “A full-featured generative UI trip planner” | Existing travel planner overlap |
| S21 | https://github.com/thesysdev/burn-the-chat-cookbook/tree/main/monid/reddit-times | Commit 14 Dec 2026 | L1 | “Turn a public Reddit discussion into an interactive newspaper.” | Existing Monid + OpenUI Reddit workflow; endpoint examples and validation |
| S22 | https://github.com/thesysdev/burn-the-chat-cookbook/commit/53a8106158ece412899ee7ffd0ba77143d62b7d5 | 14 Dec 2026 | L1 | “Recognize trailing USD labels” | Real implementation complexity: currency parsing, rate limits, fallbacks, source quote handling |
| S23 | https://github.com/CopilotKit/CopilotKit/discussions | Accessed 18 Dec 2026 | L2 | Discussion index includes “How can I actively trigger human-in-the-loop” | Same-category integration questions; not a quantified prevalence claim |
| S24 | https://github.com/ComposioHQ/composio | Accessed 18 Dec 2026 | L2 | “2000+ pre-authenticated toolkits” | Same-category integration platform and authentication/session features |
| S25 | https://x.com/openuidev | Indexed/accessed 18 Dec 2026 | L1 | Search snippet mentions “Vim, Blender, Figma, Game Boys, Kindles” | Buildathon ecosystem breadth; exact post timestamp not independently verified |

## Evidence limitations

- Leaderboard page intermittently showed “Reconnecting…” / “Couldn’t load the leaderboard”. Names/ranks were visible, but complete project descriptions and votes were not consistently available. Do not infer ideas from maker names.
- Monid registry public queries returned records, but no authenticated inspect/run was performed. Treat paths and listed prices as snapshots only.
- Search query `grants` produced irrelevant results. `tenders` produced zero. Neither result proves no grant/tender provider exists anywhere; it only means these exact registry searches did not establish one.
- L2/L3 problem statements are hypotheses and should be validated with target users or quick usability tests.
- Do not cite the previous assistant's unsupported statements as evidence; this source ledger replaces earlier uncertain claims.
