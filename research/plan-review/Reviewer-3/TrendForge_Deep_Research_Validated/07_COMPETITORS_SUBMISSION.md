# 07 — Competitor and submission check
Research date: 18 December 2026.

## Leaderboard status
The official leaderboard page currently returned “The leaderboard opens soon”, “Couldn’t load the leaderboard” and “Reconnecting…”. It did not provide dependable build entries, ranks or vote counts. “Ask Shiro” appears as a page demo/example; it is not proof of a competing submitted build.
Correct status: competitor entries and current votes NOT VERIFIED. Do not invent zero votes.

Sources:
- https://www.burnthechat.com/leaderboard/
- https://www.burnthechat.com/api/leaderboard (direct API inaccessible via current reader)

## Competitor categories to distinguish against
| Category | TrendForge differentiation |
|---|---|
| Product research dashboards | Evidence quality + unit economics + decision trace, not only trends. |
| Arbitrage scanners | Strict product identity/pack normalization before spread. |
| Sourcing tools | Supplier completeness + landed cost + margin sensitivity. |
| Ad creative generators | Creative only after opportunity validation. |
| Agentic seller assistants | Deterministic calculator, receipts and persistent watchlist. |
| Monid-heavy apps | Runtime discovery, schema inspect, spend cap, recovery and billing receipt. |

## How to scan votes when API is live
1. Fetch first page and record timestamp.
2. Follow every cursor until null.
3. Deduplicate by stable build ID.
4. Search e-commerce, seller, Amazon, product, sourcing, arbitrage, dropship, TikTok, creative, ads, Monid.
5. Save raw JSON and SHA256.
6. Re-run close to submission/voting close.
Do not treat page examples as submitted projects.

## Official dates and requirements
Official page states:
- Submission closes Dec 20, 2026, 11:59 PM PT.
- Voting closes Dec 21, 2026, 11:59 PM PT.
- Winners announced Dec 22.
- Application judges usefulness, interface fit, polish, each 1–5.
- Application requires demo video; live link optional.
- Entry: name, one-line description, track, repo/package link, ~1-minute demo.
- Public X or LinkedIn post tagging @openuidev / OpenUI and linking build is required.
- Best Use of Monid: $1,500; select on entry and show Monid in demo.
- Hottest Build: most valid upvotes; one vote per person per build; fake votes disqualify.
- First 150 accepted makers receive $100 OpenUI Cloud credits, one per maker.

Bangladesh conversion: December PT is PST (UTC−8), Bangladesh UTC+6, difference 14h. Dec 20 11:59 PM PT = Dec 21 1:59 PM Bangladesh time.

Recheck official rules before submission:
https://www.burnthechat.com/
https://www.burnthechat.com/rules/
https://www.burnthechat.com/leaderboard/
