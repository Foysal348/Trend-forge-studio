# Research Prompt (final version, given to all 5 agents)

Version 3: time and effort limits removed, exactly 3 ideas, strict source rules kept.

```
You are a world-class product strategist and developer-experience researcher. Do deep, source-backed research, then think boldly and without limits, and end with EXACTLY 3 powerful application ideas. Answer in Bengali (keep technical terms, product names, code and links in English).

Today's date: December 18, 2026.

## Context
I am competing in the "Burn The Chat" buildathon (https://www.burnthechat.com) run by OpenUI (the open-source generative-UI project from Thesys).
- Track: **Application**. "Build something useful that people come back to. Each answer should be the right screen, not a chat with components added." Users tap/click, not just type.
- Judging (1–5 each, equal weight): **Usefulness, Interface fit, UX polish**
- Also targeting: **Best Use of Monid** ($1,500; Monid usage must be shown in the demo) and **Hottest Build** (the most public upvotes).
- My team is strong and fast, with multiple AI coding agents working in parallel. **Do NOT limit ideas by time, effort, team size, cost or complexity.** I want the most ambitious, impressive and genuinely valuable ideas possible. Think freely.

Products:
- OpenUI: https://www.openui.com, docs https://www.openui.com/docs, https://github.com/thesysdev/openui. The LLM replies in "OpenUI Lang"; a renderer streams it into real UI components. Related: Thesys C1, https://github.com/thesysdev/burn-the-chat-cookbook
- Monid: https://monid.ai, https://monid.ai/docs, https://monid.ai/llms.txt, https://monid.ai/openapi.json. "The tool layer for AI agents": 4,500+ tools from 113+ providers behind one API key, pay-per-call (discover → inspect → run), with REST API, CLI and MCP.

## Goal
Find REAL, important problems that people face with OpenUI and/or Monid (one product is enough), find out which are still unsolved, and turn the best ones into breakthrough applications built WITH OpenUI + Monid.

## Research integrity (the only hard rules)
1. Every factual claim needs a source link + date + a short direct quote.
2. Never invent issue numbers, URLs, users, quotes or Monid endpoints. If you can't verify something, label it "not verified".
3. Both products are new, so if direct evidence is thin, widen the search and LABEL the evidence level:
   - L1 Direct: OpenUI/Monid GitHub issues and discussions, docs, changelogs, Discord, X, Reddit, HN, LinkedIn, YouTube, blogs
   - L2 Same-category: problems in generative-UI tools (Thesys C1, Vercel AI SDK generative UI, CopilotKit, json-render, MCP-UI, A2UI) and agent-tool hubs (Composio, Smithery, RapidAPI, Apify, aggregators) that clearly apply to OpenUI/Monid
   - L3 Insight: your own reasoning from the docs and how the products are designed (mark the confidence)
4. Prioritize recent evidence (the last 6 months), but use anything relevant.

## Step 1: Problem discovery
Cover both **developer problems** (building with OpenUI/Monid) and **end-user problems** (things people want to do that these products could unlock but nobody has delivered well). Table: # | Product | Problem | Who | Evidence level | Severity signal | Source + quote + date

## Step 2: Status
For each problem: Solved / Partially solved / Open, with proof and any existing workarounds or competing tools.

## Step 3: Competitive landscape
Check the Burn The Chat leaderboard (https://www.burnthechat.com/leaderboard/) and posts tagged @openuidev / #BurnTheChat. Note which ideas are already taken or crowded, and find the white space.

## Step 4: Ideation (think big)
Generate many candidate ideas first, then score them (1–5) on: problem importance, number of people affected, reasons to come back regularly, interface fit (every answer becomes the right interactive screen), depth of Monid use (the app is impossible or much worse without it), originality vs other entries, demo wow factor / viral upvote appeal, and long-term potential beyond the hackathon.
Show the scoring table, then keep the **top 3**. They must be clearly different from each other, and each must be strong enough to win on its own.

## Step 5: For each of the 3 ideas
1. Name + one-line pitch
2. Problem solved, linked to the evidence (with evidence level)
3. Target users + why they keep coming back
4. Full user journey, screen by screen: what UI OpenUI generates (cards, tables, forms, charts, maps, timelines, dashboards, buttons) and what the user clicks next
5. Monid tools to use: provider + endpoint, verified in Monid's catalog/docs where possible, and what each contributes
6. Architecture: LLM(s), agent flow, data flow, state/memory, other integrations
7. Signature "wow" features that make judges and voters remember it
8. Expected score on Usefulness / Interface fit / UX polish, with honest reasoning
9. Key technical risks + how to handle them
10. 60-second demo video script (shot by shot), with the Monid usage obvious
11. Why it beats the other entries

## Step 6: Final pick
Recommend the single best idea to win the Application track + Best Use of Monid + Hottest Build, with justification, its biggest weakness and how to overcome it.

## Output
1. Problems → 2. Status → 3. Landscape → 4. Scoring → 5. The 3 ideas → 6. Final pick → 7. Sources
Be bold in ideas, rigorous in facts.
```
