# Combined Problem List

Every problem reported by the research agents, merged and deduplicated.
**Evidence:** L1 = direct source · L2 = same-category tool · L3 = inference. ✔ = link checked by Claude on Dec 18, 2026.

| # | Problem | Product | Who faces it | Found by | Evidence | Status | Key source |
|---|---|---|---|---|---|---|---|
| P1 | No CopilotKit adapter: apps must register tools, inject component instructions, map streaming status, handle human input and restore form state themselves | OpenUI | Developers | A1 | L1 ✔ | **Open** (PR #1102 not merged) | [openui#1100](https://github.com/thesysdev/openui/issues/1100) (Aug 30, 2026) |
| P2 | Prompt bloat (28,804 chars / 7,075 tokens) and lost KV cache across turns | OpenUI | Developers | A1 | L1 ✔ | Backlog (open/closed state not confirmed) | [openui#1867](https://github.com/thesysdev/openui/issues/1867) (Dec 8, 2026) |
| P3 | Generated UI cannot react to time passing (no timer in OpenUI Lang) | OpenUI | Developers | A1 | L1 ✔ | Backlog; host-side timer works as a workaround | [openui#1995](https://github.com/thesysdev/openui/issues/1995) (Dec 16, 2026) |
| P4 | Developers must choose between a framework-owned shell and the OpenUI AgentInterface pattern | OpenUI | Developers | A1 | L1/L3 | Partially solved | openui#1100 + integrations page |
| P5 | Form replay, action lifecycle and host state are split differently across integrations | OpenUI | Developers | A1 | L1/L3 | Open | openui#1100 |
| P6 | Discover → inspect → run is a multi-step flow | Monid | Developers | A1 | L1 ✔ | Solved at API level; the UX is up to the app | docs.monid.ai/api |
| P7 | Async runs (HTTP 202 + polling) and provider errors need careful handling (`status` and `providerResponse.httpStatus` are separate) | Monid | Developers / end users | A1 | L1 ✔ | The app is responsible | [docs.monid.ai/api/run](https://docs.monid.ai/api/run.html) |
| P8 | Endpoint availability, schema and price change at runtime, so nothing should be hardcoded | Monid | Developers | A1 | L1/L3 | By design | monid.ai/llms.txt |
| P9 | No write actions: "Monid is focused on reading and fetching data, not app actions" | Monid | App developers | A1 | L1 ✔ | By design; use Composio or Zapier for writes | [monid.ai/llms.txt](https://monid.ai/llms.txt) |
| P10 | Raw tool output is not a screen ready for decisions | OpenUI + Monid | End users | A1 | L3 | **Open (product gap)** | inference |
| P11 | Conflicts between sources, freshness and provenance need first-class UX | OpenUI + Monid | Decision makers | A1 | L3 | **Open (product gap)** | inference |
| P12 | Persistent watchlists and recurring workflows need state beyond a one-off answer | OpenUI + Monid | Repeat users | A1 | L3 | **Open (product gap)** | inference |
| P13 | A valid interface isn't always a helpful one: did the UI actually help the user finish the task? | OpenUI | Product teams | A2 | L1 ✔ | Partially solved (Review exists); outcome gap open | [openui.com/docs/review](https://www.openui.com/docs/review) |
| P14 | Generation/rendering errors in production | OpenUI | Developers | A2 | L1 ✔ | **Solved** by Reliability + Autofix, so don't build this | [docs/autofix](https://www.openui.com/docs/autofix) |
| P15 | Jobs/opportunities scattered across sites; hard to compare and track | End users | Job seekers | A2 (A1 similar) | L2/L3 | Many point tools exist; gap is the whole workflow | inference |
| P16 | Repo intelligence split across GitHub, packages and security signals | Developers | Maintainers | A2 | L2/L3 | Partial tools exist | inference |
| P17 | Local hazard/incident info fragmented, needs provenance | End users | Residents | A2 (A1 similar) | L2/L3 | Monid has no official emergency feeds | inference |
| P18 | No stable item IDs in `@Each` dynamic lists | OpenUI | Developers | A3 | L1 ✔ | Open | [openui#1989](https://github.com/thesysdev/openui/issues/1989) (Dec 16) |
| P19 | DatePicker in a form can't be reached or opened with the keyboard (accessibility) | OpenUI | End users / developers | A3 | L1 ✔ | Open | [openui#1972](https://github.com/thesysdev/openui/issues/1972) (Dec 15) |
| P20 | **One apostrophe or open bracket in a model's note wipes out the whole reply, with no error** | OpenUI | End users / developers | A3 | L1 ✔ | Open, critical | [openui#1978](https://github.com/thesysdev/openui/issues/1978) (Dec 15) |
| P21 | LangGraph "protocol v2" event streaming is being retired, so `@openuidev/langchain` must adapt | OpenUI | Developers | A3 | L1 ✔ | Open | [openui#1981](https://github.com/thesysdev/openui/issues/1981) (Dec 15) |
| P22 | Inline citations `[n]` not rendered or numbered | OpenUI | Research apps / users | A3 | L1 ✔ | Open | [openui#1963](https://github.com/thesysdev/openui/issues/1963) (Dec 15) |
| P23 | Empty response (500/429) with no friendly message when credits run out | OpenUI | End users | A3 | L1 ✔ | Open since May 13 | [openui#514](https://github.com/thesysdev/openui/issues/514) |
| P24 | Generation is not 100% reliable: OpenUI's own benchmark shows 92.9% completion, 2 blank screens in 1,104 runs, best pairing 99.5% | OpenUI | All | A3 | L1 ✔ | Partially solved (Autofix, DevTools, onError) | [docs/openui-lang/reliability](https://www.openui.com/docs/openui-lang/reliability) |
| P25 | Founders and PMs research real problems across fragmented sources (Reddit, HN, web, GitHub) | End users | Founders / PMs | A3 | L3 | Product gap | inference |
| P26 | Travel plans break on disruption; planners focus on planning, not recovery | End users | Travellers | A3 | L3 | Product gap | inference |
| P27 | Default prompt tells the LLM to "generate realistic/plausible data" when real data is missing, which risks fabricated UIs | OpenUI | Devs / end users | A4 | L1 ✔ | Open | [openui#959](https://github.com/thesysdev/openui/issues/959) (Aug 11) |
| P28 | `extractToolResult` returns null for image/audio/resource tool results | OpenUI | Developers | A4 | L1 ✔ | Open (PR #1935) | [openui#1866](https://github.com/thesysdev/openui/issues/1866) (Dec 8) |
| P29 | A form button sends the whole store; streaming `$binding` defaults stick at a truncated value | OpenUI | Devs / end users | A4 | L1 ✔ | Open (PRs #1899, #1153) | [openui#1898](https://github.com/thesysdev/openui/issues/1898), [#767](https://github.com/thesysdev/openui/issues/767) |
| P30 | Security: shared demo user ID across sessions; `@OpenUrl` opens any protocol | OpenUI | Devs / security | A4 | L1 ✔ | In review (PR #1826) | [openui#1827](https://github.com/thesysdev/openui/issues/1827) (Dec 6) |
| P31 | **Apify pricing drift: 10 endpoints no longer match live pricing** | Monid | Devs / users (billing) | A4 | L1 ✔ | Open | [monid#290](https://github.com/monid-ai/monid/issues/290) (Nov 24) |
| P32 | `price.amount` is an object in live responses, not a number (docs mismatch; maintainers say the nesting is intentional) | Monid | Developers | A4 | L1 ✔ | Open | [monid#109](https://github.com/monid-ai/monid/issues/109) (Oct 9) |
| P33 | A TIMEOUT discards run state, so an async run can't be recovered | Monid | Developers | A4 | L1 ✔ | Open | [monid#26](https://github.com/monid-ai/monid/issues/26) (Sep 16) |
| P34 | Async loop abandons jobs after poll failures | Monid | Developers | A4 | L1 ✔ | **Closed Dec 18** (PR #262) | [monid#260](https://github.com/monid-ai/monid/issues/260) |
| P35 | No wallet auto-recharge or funding API | Monid | Devs / teams | A4 | L1 ✔ | Open | [monid#153](https://github.com/monid-ai/monid/issues/153) (Oct 18) |
| P36 | Outbound calls (saperly /place-calls) fail for non-whitelisted countries | Monid | End users | A4 | L1 ✔ | Open | [monid#83](https://github.com/monid-ai/monid/issues/83) |
| P37 | Subscription fatigue + chatbots answering with a wall of text | End users | Founders / analysts | A4 | L2/L3 | White space | Thesys blog (not verified by Claude) |
| P38 | Autofix stream stalls at a ``` inside a string; `stripFences` opens a fence mid-line, so nothing renders | OpenUI | Devs / end users | A5 | L1 ✔ | Backlog (PR #1926); #1440 maybe fixed on main | [openui#1925](https://github.com/thesysdev/openui/issues/1925), [#1440](https://github.com/thesysdev/openui/issues/1440) |
| P39 | Required RadioGroup and Slider reject their displayed defaultValue | OpenUI | Devs / end users | A5 | L1 ✔ | Backlog (PR #1900) | [openui#1869](https://github.com/thesysdev/openui/issues/1869) |
| P40 | AG-UI image parts silently dropped (multimodal) | OpenUI | Developers | A5 | L1 ✔ | In review | [openui#1768](https://github.com/thesysdev/openui/issues/1768) |
| P41 | No component allow-list, so the prompt bloats | OpenUI | Developers | A5 (A1 similar #1867) | L1 ✔ | Open (PR #658) | [openui#633](https://github.com/thesysdev/openui/issues/633) |
| P42 | Conventional GenUI apps call the LLM on every click ("Every click costs tokens") | GenUI category | End users | A5 | L1 ✔ | **Solved by OpenUI `Query()`/`Mutation()`**: "No click goes through the model." Most apps don't use it | [docs/architecture](https://www.openui.com/docs/openui-lang/architecture), [queries-mutations](https://www.openui.com/docs/openui-lang/queries-mutations) |
| P43 | An agent picking the wrong tool spikes cost: one premium tool at $0.324/page lifted Monid's all-in average to $1.72 (vs $0.08 scraping per run) | Monid | Devs / users | A5 | L1 ✔ | Partially solved (run caps → `BLOCKED` status) | [Monid benchmark blog](https://monid.ai/info/blog/benchmark/monid-vs-apify-for-ai-agents-which-returns-more-accurate-data) |
| P44 | Monid has no consumer/no-code UI; it is CLI/MCP/SKILL.md only | Monid | Non-technical users | A5 | L1/L3 | Open | monid.ai |
| P45 | Cross-signal triangulation gap (e-commerce/B2B data silos) | End users | Sellers / analysts | A5 | L3 | Open | inference |

## Problems confirmed by several agents
- **Monid async + provider errors** (P7): A1, A2. Both say `COMPLETED` ≠ provider success.
- **Monid is read-only** (P9): A1, A2. App actions must live in our own backend.
- **Multi-source conflict, provenance and freshness** (P11): A1, A2.
- **Opportunity/job discovery + tracking** (P15): A1 (OpportunityOS), A2 (#1 pick).
- **Local situational intelligence** (P17): A1 (SignalDesk #1), A2 (Civic Pulse #3), A3 (CivicPulse, scored 37).
- **Job/career workflow** (P15): A1, A2, A3 (JobPilot #3). **All three agents.**
- **Source provenance / evidence UX** (P11, P22): A1, A2, A3.
- **Monid discover → inspect → run, async + errors** (P6, P7, P33): A1, A2, A3, A4.
- **Grounding / no invented data** (P11, P27): A1, A2, A3, A4, A5 (**all 5**).
- **Cost visibility / budget cap for Monid** (P7, P31, P43): A1, A2, A4, A5.
- **Market/competitor "war room" intelligence**: A3 (SignalOS), A4 (SignalRoom), A5 (SignalWarRoom), A1 (SignalDesk, local variant).

## Note on Agent 1's findings
The verified L1 problems (P1–P3) are **developer problems** inside OpenUI. Agent 1's ideas instead target the **L3 product gaps** (P10–P12): turning raw tool data into trustworthy, decision-ready, persistent screens. Those gaps are reasoned inferences, not user complaints that anyone has documented.

## Opportunity: our app can work around OpenUI's open bugs (A3)
To lift UX polish, the app should handle P20 (keep the last valid screen when parsing fails), P23 (show a friendly message when credits run out), P19 (a keyboard-accessible date input) and P22 (render our own citations). Judges will notice this robustness.

## Key discovery from Agent 4: Monid's own GitHub repo
[github.com/monid-ai/monid](https://github.com/monid-ai/monid) (6.2k stars) has **real issues from Monid users** (P31–P36). This is the first **L1 user-reported** Monid evidence across all agents.
