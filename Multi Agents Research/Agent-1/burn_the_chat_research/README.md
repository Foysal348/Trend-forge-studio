# Burn The Chat — Final Research Handoff

**Research cut-off:** 18 December 2026  
**Language:** Bengali (technical terms, APIs, product names and links remain English)  
**Purpose:** Share with another AI agent for independent critique, source verification and implementation planning.

## Package contents

1. `01_FINAL_RESEARCH_BN.md` — Updated strategy report: problem discovery, status, competition, scoring, exactly three product concepts, architecture, demos and final pick.
2. `02_AGENT_HANDOFF_PROMPT.md` — Copy/paste prompt for Claude/Gemini/another coding or research agent.
3. `03_SOURCE_REGISTER.md` — Source register with URLs, dates, evidence levels, direct quotes and verification notes.
4. `04_MONID_INTEGRATION_SPEC.md` — Verified Monid API workflow, integration rules, endpoint confidence and implementation checklist.
5. `05_DECISION_AND_EXECUTION.md` — Recommended product, MVP slice, acceptance criteria, demo checklist and risks.

## Important corrections vs earlier draft

- The live OpenUI integrations page now visibly lists integrations such as LangGraph Platform, Google ADK, Vercel AI SDK, Mastra, Agno, assistant-ui, Volcengine ChatKit, channels, SwiftUI, Jetpack Compose, Angular, Lynx, React Native, Vue and Svelte. Do not claim OpenUI has no agent-framework integrations generally.
- OpenUI issue #1100 is specifically a requested first-party CopilotKit adapter; the issue is shown as Open and linked PR #1102 is also shown as Open in the live GitHub page snapshot. This is narrower than a generic “OpenUI integration gap.”
- Monid documentation explicitly says it is focused on reading/fetching data, not writing SaaS actions. Use a separate, authorized action layer for mutations.
- The official leaderboard page did not reliably render a full live list in the current browser snapshot (“Couldn’t load the leaderboard” / “leaderboard opens soon”). Earlier cached scrape exposed some rank/name rows, but these are not sufficient to verify what each project actually does. The report therefore labels entry-level competitive saturation as **not verified**.
- Deadline conversion corrected: 20 Dec 2026 11:59 PM Pacific Time (PST, UTC−8) converts to 21 Dec 2026 1:59 PM Bangladesh Time (UTC+6). Verify on the submission page immediately before submission.

## How another AI should use this package

Read all files in order. Treat source excerpts and statuses as a dated research snapshot, not eternal facts. Re-open every source before making a current claim. Do not invent provider endpoint paths. Use Monid Discover → Inspect → Run. Then independently challenge the top-3 scoring and the SignalDesk recommendation.
