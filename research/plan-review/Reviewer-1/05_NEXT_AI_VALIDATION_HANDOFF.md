# Independent AI Handoff — TrendForge v2 Validation

You are the next independent reviewer. Read, in order:
1. `README.md`
2. `04_DEEP_VALIDATION_ADDENDUM_V2.md`
3. `01_INDEPENDENT_REVIEW_BN.md`
4. `02_SOURCE_REGISTER.csv`
5. `03_REVIEW_LIMITATIONS_AND_NEXT_STEPS.md`

Do not accept earlier endpoint prices as current. The v2 addendum explicitly withdraws the previous exact TikTok/1688 claims as live-verified because current directory pages conflict with older indexed material and the registry API could not be fetched.

Your first job is to obtain the four missing project files:
- docs/plan/final-plan.md
- research/synthesis/problems.md
- research/synthesis/monid-live-test.md
- research/synthesis/competitors.md

Then:
A. Map every P1–P45 item against the new findings and mark duplicate/extends/new.
B. Call Monid public registry for exact terms (TikTok Shop, Amazon product/search, 1688, Reddit, MiniMax image, ElevenLabs TTS, HeyGen video). Capture raw JSON, endpoint IDs, exact price + billing unit, p50, p95, health, timestamp.
C. For each endpoint, run Discover → Inspect → Run and validate provider-level status and real returned fields. Keep raw receipts.
D. Retrieve Burn The Chat leaderboard API using cursor pagination and preserve raw JSON + capture timestamp; report current project name and votes only if verified.
E. Re-check whether OpenUI PR #1979/#1991/#1973 and Monid PRs/issues are merged/released, and match fixes to the exact installed package version.
F. Produce a final plan diff: Keep/Change/Cut, exact patch, tests, owner, acceptance evidence.
G. Do not call a directory page a live endpoint test. Do not treat a Monid run marked COMPLETED as provider success. Do not treat service-level uptime as endpoint health. Do not invent missing values.

Expected deliverables:
- Updated plan with tracked changes
- P1–P45 status matrix
- Live endpoint registry and run receipts
- Competitor leaderboard snapshot
- Demo acceptance checklist
- New ZIP with source ledger and SHA-256 manifest
