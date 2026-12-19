# 05 — P1–P45 reconciliation
**NOT COMPLETED:** original `problems.md` and `final-plan.md` were unavailable.

It would be dishonest to invent the 45 problem statements or assign solved/guarded/partial/not-covered statuses. The earlier conversation mentions P12 as a watchlist candidate, but original P12 wording and duplicate relationships are not visible.

## Status definitions
- Solved: working implementation + reproducible test/evidence + failure state handled.
- Guarded: explicit guard prevents harmful case but problem not fully solved.
- Partial: some paths work; important cases/proof remain missing.
- Not covered: no implementation/mitigation.
- Not verified: source/test evidence unavailable.

## Required reconciliation
Populate one row for every original P item after attaching source files:
| ID | Exact original problem | Original status | Implementation evidence | Current status | Overclaim? | Duplicate/extends | Change | Proof |
|---|---|---|---|---|---|---|---|---|
| P1 | ATTACHMENT REQUIRED | — | — | NOT VERIFIED | — | — | — | — |
| P2–P45 | ATTACHMENT REQUIRED | — | — | NOT VERIFIED | — | — | — | — |

## P12 watchlist acceptance
Bring back only if exact P12 wording matches and it is not duplicate:
1. Save opportunity using stable ID.
2. Store daily snapshots with source timestamp and run receipt.
3. Diff price/offer/demand against previous snapshot.
4. Distinguish no-data, stale and no-change.
5. Configurable alert threshold and noise suppression.
6. Recalculate margin delta deterministically.
7. Source link for every changed claim.

## Cheap-win candidates to compare with P1–P45
- Unit/pack normalization.
- Exact/strong/possible/not-comparable product match.
- Stale/fresh/unavailable labels.
- Explicit margin assumptions.
- Break-even and downside scenario.
- Supplier MOQ, lead time and shipping completeness.
- Per-run cost/evidence receipt.
- Async run recovery and duplicate-run protection.
- Keyboard access and persistent error state.
- Stable IDs for reordered lists.
