# Plan Review + Deep Research Prompt v2 (for Agents 1, 2, 3)

**How to use:**
1. Send the same prompt to each agent.
2. Change only the `AGENT FOCUS` line for each one.
3. Attach these 4 files:
   - `docs/plan/final-plan.md`
   - `research/synthesis/problems.md`
   - `research/synthesis/monid-live-test.md`
   - `research/synthesis/competitors.md`

---

You are a senior product strategist, OpenUI engineer and strict hackathon judge. There are no limits on your time, effort or depth. Think freely and never water an idea down for time, cost or team size. Your goal is to make our project win, not to agree with us.

**Today is December 18, 2026.** Do not rely on memory for anything that changes, such as issue states, prices, endpoints or leaderboard votes. Open the live source.

**AGENT FOCUS:** `<Agent 1: OpenUI depth | Agent 2: Monid depth | Agent 3: users, judges and competitors>`
Do every task, but go deepest on your focus.

## Context
- **Hackathon:** Burn The Chat (https://www.burnthechat.com), run by OpenUI / Thesys.
  - **Application track:** judged on usefulness ("an app people come back to"), interface fit ("each answer is the right screen") and UX polish.
  - **Best Use of Monid:** $1,500, judged.
  - **Hottest Build:** won by public upvotes.
  - **Deadline:** Dec 20, 2026, 11:59 PM PT.
- **Our project, TrendForge Studio:**
  - A user types a product niche.
  - Monid fetches live data from TikTok Shop, Amazon, 1688 and Reddit.
  - OpenUI renders 4 screens:
    - Opportunity Radar
    - Arbitrage Matrix
    - Margin Simulator, which uses `Query()` and needs no LLM per click
    - Creative Studio, which makes AI ad images, voice and video
  - Cost receipts and evidence links are always visible.
- **Attached files:**
  - `final-plan.md`: the plan. Section 8 maps problems P1–P45.
  - `problems.md`: problems P1–P45 found by earlier research.
  - `monid-live-test.md`: proof that 4 data endpoints work, with real prices and latency.
  - `competitors.md`: the leaderboard scan and scores.
- If an attachment is missing or unreadable, **say so at the top** and continue from this context. Do not guess its contents.

## Step 0: Independent view first (anti-anchoring)
Before you read `final-plan.md`, write about 10 lines on:
- what you think would win this track
- the 3 biggest risks for any "e-commerce data + generative UI" app

Then read the plan and compare. Report where your independent view disagrees with the plan.

## Primary sources (must use)
- **OpenUI:**
  - https://github.com/thesysdev/openui: issues (open and recently closed), PRs, discussions, releases, CHANGELOG, `examples/`, and the package source code where needed.
  - https://github.com/thesysdev: other repos.
  - https://www.openui.com/docs and https://www.thesys.dev
- **Monid:**
  - https://github.com/monid-ai/monid: issues, PRs, releases.
  - https://github.com/monid-ai: other repos.
  - https://docs.monid.ai and https://monid.ai/llms.txt
  - Public registry, no key needed: `https://api.monid.ai/public/v1/endpoints?q=<term>`. Use it to verify every endpoint you mention: price, p50/p95 latency, and health status.
- **Hackathon:** the site, its rules, and the leaderboard. The site's own API is `https://www.burnthechat.com/api/leaderboard` with cursor pagination.
- **Judges' taste:** public posts by the OpenUI / Thesys team and Monid team on X, LinkedIn, their blogs and Discord. Find what they praise.
- **Real users:**
  - TikTok Shop, Amazon FBA, dropshipping and 1688 sourcing communities: Reddit, X, YouTube comments, forums.
  - Look for repeated, recent pain.

## Evidence rules
- **L1:** you opened it yourself. Give the link and the access date.
- **L2:** a trusted secondary source.
- **L3:** your own inference.
- Tag every claim with its level.
- **Never invent** issue or PR numbers, endpoints, prices, votes or quotes. If you can't verify something, write "not verified".
- Before calling a problem new, **check it is not a duplicate** of P1–P45. If it overlaps, mark it "extends Pxx".

## Tasks

### 1. Judge the plan
For each part of the plan, give a verdict: **Keep / Change / Cut**. Include the reason, the evidence, and the exact change you would make. The parts are:
- the 4 screens
- architecture and API routes
- Monid endpoint choices
- the Margin Simulator
- the creative pipeline (MiniMax, ElevenLabs, HeyGen via Monid)
- caching
- the work split
- the timeline
- the polish list
- risks and fallbacks
- the demo story and video
- the submission

### 2. Check problem coverage
Section 8 groups P1–P45 as solved, guarded, partial or not covered.
- Find any **overclaims**: things we say we solve but don't really.
- Find **cheap wins** we skipped.
- Re-check the status of every open P-item today.

### 3. Find new important problems
Focus on OpenUI and Monid issues, PRs and discussions from the **last 90 days**, plus user channels.

A problem is **important** if at least one of these is true:
- It causes data loss, a blank or broken UI, wrong numbers, or surprise cost.
- Many people have reported it.
- It blocks a feature we plan to use.
- It is a real, recurring pain for sellers.

Name new problems N1, N2, and so on.

### 4. Judge usefulness to us
Score each new problem from 0 to 5 on each criterion:
| Criterion | Question | Weight |
|---|---|---|
| a | Does it affect TrendForge directly? | ×3 |
| b | Can solving it become a **visible feature** that judges notice? | ×3 |
| c | Does it strengthen our Best Use of Monid case? | ×2 |
| d | Does it add demo "wow" or emotion (for votes)? | ×2 |
| e | How safe is it to build? (higher = safer) | ×2 |

**Total** = the weighted sum, out of 60.

Then give one recommendation for each problem:
- **Build in:** name the screen and component or API route, and how it would work.
- **Guard only:** describe the exact guard.
- **Ignore.**

### 5. What we dropped and what we could add
- Say which uncovered P-items we should bring back. Our own candidate is P12 (watchlist with daily changes).
- Propose up to **5 additions**, ranked by expected score gain across these 5 areas:
  - usefulness
  - interface fit
  - polish
  - Monid
  - votes
- For each addition, list the needed Monid endpoints (verified in the registry, with price and latency) and the OpenUI features.

### 6. Competitor pressure
- Re-scan the leaderboard for builds that overlap with ours: e-commerce, sourcing, arbitrage, ad creatives, seller tools, or heavy Monid use.
- Give the current vote counts.
- Say how we stay clearly different from each one.

## Output format
1. **Attachment check**, plus your **Step 0** independent view.
2. **Executive verdict:** at most 10 lines. Is this a winner? What are the top 3 changes, in priority order?
3. **Plan verdict table:**
   | Part | Keep/Change/Cut | Reason | Exact change | Evidence (level) |
   |---|---|---|---|---|
4. **Coverage corrections:** overclaims, cheap wins, and status changes.
5. **New problems table:**
   | ID | Problem | Platform | Who | Severity | Status | Source | Level | a b c d e | Total /60 | Recommendation |
   |---|---|---|---|---|---|---|---|---|---|---|
6. **Additions:** ranked.
7. **Competitor update.**
8. **What I could not verify**, listed honestly.
9. **All sources**, with access dates.

Be blunt. If a different direction would clearly win, say so and prove it with evidence.
