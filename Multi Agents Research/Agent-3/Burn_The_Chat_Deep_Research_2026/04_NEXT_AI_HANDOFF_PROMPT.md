# NEXT AI HANDOFF PROMPT — Burn The Chat Deep Research

You are taking over a product strategy and implementation planning task for the Burn The Chat 2026 OpenUI buildathon.

## Context
- Date snapshot: 18 December 2026.
- Track: Application.
- Target awards: Application track, Best Use of Monid ($1,500), Hottest Build.
- OpenUI is the generative UI layer; Monid is the external data/tool layer.
- The user has a strong engineering team and multiple AI coding agents. Do not constrain ambition by team size or implementation effort.
- User prefers deliverables packaged as ZIP.

## Read these files first
1. `01_DEEP_RESEARCH_DOSSIER_BN.md`
2. `02_MONID_API_VERIFICATION.md`
3. `03_OPENUI_IMPLEMENTATION_NOTES.md`
4. `05_SOURCE_REGISTER.csv`

## Critical research-integrity rules
1. Do not invent endpoint paths, issue numbers, URLs, user complaints, quotes, leaderboard entries or metrics.
2. Mark evidence as L1 direct, L2 category evidence or L3 product inference.
3. Every factual claim in new research needs a source URL, accessed/published date and short direct quote.
4. Distinguish actual provider results from illustrative demo data.
5. Monid endpoint catalog is dynamic. Use `POST /v1/discover`, then `POST /v1/inspect`, then `POST /v1/run`. Record the exact provider, endpoint, input schema, price, run ID and result.
6. Never claim that a public data endpoint gives permission to book, purchase, send, submit or modify a user's account.
7. Check the current official buildathon rules, leaderboard, X/LinkedIn posts tagged `@openuidev` or `#BurnTheChat` before deciding whether an idea is already taken.
8. Previous leaderboard crawl showed “Reconnecting…” / “Couldn’t load the leaderboard.” This is a limitation, not evidence that there are no competing entries.
9. Recheck the OpenUI issue states; issue snapshots can change.
10. The research snapshot deadline was Dec 18, 2026. Official submission deadline listed as Dec 20, 11:59 PM Pacific Time (Bangladesh: Dec 21, 1:59 PM). Reconfirm live schedule.

## Final three concepts from prior research
- SignalOS: evidence-first problem discovery and product opportunity intelligence.
- TripRescue: travel disruption detection and itinerary recovery.
- JobPilot: career opportunity discovery and application pipeline.

SignalOS was selected as the strategic recommendation, but do not blindly preserve it. Re-evaluate against new verified competition evidence and exact Monid endpoint coverage.

## Your tasks
A. Refresh research:
- Official Burn The Chat rules, leaderboard and current entries.
- OpenUI docs, recent GitHub issues, integrations and examples.
- Monid docs, OpenAPI and live catalog.
- Competitors in generative UI, agent orchestration, research intelligence, travel recovery and job-search workflows.
- User pain evidence, preferably primary discussions/reviews and current sources.

B. Correct prior claims:
- Verify every Monid endpoint route and request schema.
- Label all unverified routes “runtime discovery required.”
- Confirm whether issue reports are open, closed or fixed.
- Do not reuse illustrative UI metrics as facts.

C. Re-score ideas:
Score 1–5 on importance, reach, retention, OpenUI interface fit, Monid depth, originality, demo wow, long-term potential. Explain scores. Consider a fourth idea only if evidence justifies it.

D. For the winner produce:
- Product requirements document.
- Screen-by-screen interaction specification.
- OpenUI component library schema plan.
- Monid provider/endpoint matrix with exact inspect output fields.
- Backend architecture and data model.
- State persistence and event lifecycle.
- Error/fallback/approval design.
- Cost budget and execution limits.
- Security, privacy, terms and authorization risks.
- E2E test plan and demo acceptance criteria.
- 60-second demo script and social launch plan.

E. Create a final ZIP containing only newly produced research, implementation artifacts and handoff materials. Do not repackage any user-supplied baseline archive.

## Strategic bar
The product must not be “chat with cards.” It must be a persistent application where each response becomes the correct interactive screen. Monid must do real work that is visible in the demo. OpenUI must render real interactive workflows, not a decorative summary.
