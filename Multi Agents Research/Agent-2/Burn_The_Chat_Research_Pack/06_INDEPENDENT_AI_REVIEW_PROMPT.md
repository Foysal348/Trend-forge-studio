# 06 — Prompt for Another AI (Independent Review + Build Decision)

You are an independent senior product strategist, developer-experience researcher, and staff-level full-stack architect. You have been given this ZIP as a research handoff for the Burn The Chat buildathon (as of 18 December 2026).

## Your mission

Critically audit the research rather than agreeing with it. The goal is to select and specify ONE application that can credibly compete for:
1. OpenUI Application track (Usefulness, Interface fit, Polish)
2. Best Use of Monid ($1,500; actual Monid usage must be visible in the demo)
3. Hottest Build (valid public upvotes)

## Mandatory rules

1. Read all files in the ZIP before recommending anything.
2. Preserve evidence levels L1/L2/L3. Never present inference as direct user evidence.
3. Re-verify current official Burn The Chat rules and deadline. The report's date is 18 Dec 2026; the deadline is near.
4. Re-verify Monid live registry records and inspect exact schemas/prices before hard-coding. The ZIP's prices are dated snapshots.
5. Do not invent endpoint names, input fields, prices, source quotes, project names or leaderboard ranks.
6. Monid is a data/tool gateway; do not attribute write actions to it unless a specific side-effect endpoint is verified. The app should own state transitions and user actions.
7. Do not build a generic chat UI, travel planner clone or Reddit digest clone. The official cookbook already contains a trip planner and Reddit Times.
8. For Civic Pulse, do not treat social posts, maps listings or weather as official emergency alerts. Safety source hierarchy and human verification are mandatory.
9. For Opportunity OS, do not claim grants/tenders coverage unless the exact live endpoints and sources are verified. The report's live query found jobs endpoints, but no tender endpoint and no verified grant endpoint.
10. Use real data in the demo. Any simulated data must be clearly labelled.

## Tasks

### A. Audit the evidence
- List every factual claim that needs re-verification.
- Identify weak, stale, contradictory or unsupported claims.
- Correct any mistakes in the report.
- Add source links, access date and short direct quote for new factual claims.

### B. Re-evaluate the three concepts
Score Opportunity OS (jobs-first), Repo Command and Civic Pulse from 1–5 on:
- importance
- affected users
- recurring use
- OpenUI interface fit
- actual Monid depth
- originality vs cookbook/leaderboard
- demo wow
- execution/data risk (reverse-score or show separately)

Do not let a high theoretical impact compensate for missing data sources.

### C. Choose exactly one final product
State:
- product name and one-line pitch
- primary user and job-to-be-done
- why the product is not merely a chatbot
- why OpenUI is essential
- why Monid is essential
- exact verified provider + endpoint list
- exact schema fields from Inspect
- expected cost per demo run with explicit assumptions
- one-minute demo storyboard
- failure states and fallback

### D. Produce implementation-ready specification
- screens and click-by-click journey
- OpenUI component library and OpenUI Lang examples grounded in actual signatures
- backend API contracts
- database schema
- agent/tool orchestration
- caching, deduplication and state persistence
- security, privacy and consent
- tests and acceptance criteria
- deployment plan

### E. Make a hard recommendation
Do not hedge with multiple winners. Select one. Explain the biggest weakness and how to mitigate it before submission.

## Output language
Bengali, retaining technical terms, product names, endpoint paths, code and links in English.
