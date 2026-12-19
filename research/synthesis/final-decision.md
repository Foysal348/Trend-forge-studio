# Final Decision: synthesis of 5 research agents

_Status: **DRAFT, awaiting the owner's choice** · Dec 18, 2026_

## 1. What 5 agents agree on (strong signals)
| Signal | Agents |
|---|---|
| Every number must come from real data with source + run ID. No invented data (openui#959 ✔) | 5/5 |
| Show Monid **discover → inspect → run** + cost visibly in the demo | 5/5 |
| Market/competitor/evidence **"war room"** intelligence | A3, A4, A5 (+A1 local variant) |
| Job/career pipeline | A1, A2, A3, A4. **Crowded market** (A3) |
| Cost preview + hard budget cap (`BLOCKED`) + failover | A1, A2, A4, A5 |
| A tool that solves Monid's own developer problems (ToolLens / MonidPilot) | A4, A5 |

## 2. Verified facts that change the game
1. **OpenUI `Query()`/`Mutation()`**: clicks, sliders and filters call our tools **without the LLM** ("No click goes through the model"). Most entries won't use this, so it is a polish and speed differentiator.
2. **Monid has data AND generative media in one wallet** (✔ MiniMax image, ElevenLabs TTS, HeyGen video). No verified Application entry combines them.
3. **A competitor (Bounty Desk) already shows discover → inspect → run + a USD cap.** Showing the Monid flow alone is no longer enough to stand out.
4. **The cookbook already has a Trip Planner and Reddit Times.** Avoid both.
5. **Monid's GitHub has real open user issues** (pricing drift #290, `price.amount` object #109, timeout state loss #26). Handling them visibly proves depth.

## 3. Finalists
| | **A. TrendForge Studio** (A5) | **B. Signal War Room** (A3 + A4 + A5 merged) | **C. Career OS** (A1–A4) |
|---|---|---|---|
| One line | Product niche → TikTok Shop × Amazon × 1688 × Reddit arbitrage → zero-LLM margin sliders → AI ad creatives | Pick companies/market → evidence war room → click a spike → root cause → watchlist "What changed" | Job feed → compare → fit/gap → kanban |
| Usefulness | 5: sellers make money | 5: founders/PMs/VCs | 5 |
| Interface fit | 5: matrix, sliders, media studio | 5: dashboards, drill-down | 5 |
| Monid depth | **Highest: 7+ providers, data + media** | High: Exa, Apollo, Ahrefs, Reddit, HN, Polymarket | Medium: 2–4 job endpoints |
| Originality | **Highest (only 1 agent thought of it)** | Medium: 4 agents thought of it, so other teams may too | Low: crowded |
| Viral / Hottest Build | **Highest: AI video ad on screen** | Medium-high | Medium |
| Main risk | Video latency, many providers, e-commerce niche | Becoming "a report generator" | Generic |

## 4. Claude's recommendation
**A. TrendForge Studio, built on B's evidence engine.**
- Take the A5 core flow (arbitrage → zero-LLM margin simulator → creative studio).
- Add the strongest pieces from the other agents:
  - Evidence drawer: click any number to see the source URL, Monid run ID and cost (A1, A3, A4)
  - Pre-flight cost card + Fast ↔ Deep slider + `BLOCKED` cap (A4, A5)
  - "What changed since yesterday?" watchlist for the return loop (A1, A2, A4)
  - Contradiction radar: viral hype vs real buyer complaints (A1, A5)
  - Last-valid-screen fallback, a friendly credit-out message and our own citations (A3)
  - Defensive `price.amount` parser and a persisted `runId` (A4)
- Fallback if e-commerce data is too unreliable in live tests: switch the vertical to **B** (company war room). Same engine, different providers.

## 4b. Findings from the second, full read of all 36 files
1. **None of the 5 agents made an authenticated Monid call.** Every endpoint is "in the catalog", not "tested". The first build step must be a live discover → inspect → run with our key.
2. **Bounty Desk contradiction:** A4 says it shows a *live* Monid run (video "Live Monid Run, 61s"); A5 says its Monid flow uses *simulated fixtures* (a second video, "60s"). Both videos exist; the content was not checked. We should watch them.
3. **Monid media is not fully unique:** A5 itself lists ECLIPSE (Monid ElevenLabs) and Forkquill (Monid MiniMax), though in the Wildcard track. Combining *data + media* in an *Application* is still unclaimed (as far as verified).
4. **Write actions:** Monid's docs say it is read-only, but AgentMail endpoints exist in the catalog (A4). Sending email is possible in principle but not verified. Don't promise it.
5. **`toolProvider` runs in the browser** (OpenUI docs). Every Monid call must go through our `/api/*` routes.
6. **Budget:** HeyGen avatar video costs $3–6/min and Apollo $0.026/call. Our free Monid credit is small ($1–10). We need a top-up or a strict demo budget.
7. **War-room collision risk:** 4 agents converged on it independently, so other teams likely did too.
8. A2 notes that the cookbook commit history shows real-world pain (currency parsing, rate limits, fallbacks). Expect the same.

## 5. Open question for the owner
→ A, B or C? (or A + B as above)
