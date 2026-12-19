# 🔥 Burn The Chat: Project Hub

> Entry for the **OpenUI Buildathon "Burn The Chat"**: https://www.burnthechat.com

| | |
|---|---|
| **Track** | Application ("Slow Burn") → 14" MacBook Pro M5 Max |
| **Bonus prizes** | Best Use of Monid ($1,500) · Hottest Build (upvotes) |
| **Judging** | Usefulness · Interface fit · UX polish (1–5 each) |
| **Submission deadline** | Dec 20, 2026, 11:59 PM PT (= Dec 21, 1:59 PM Bangladesh time) |
| **Current stage** | 🚀 Built & Verified: **TrendForge Studio** (`npm run build` + unit tests + HTTP smoke tests PASS) |

---

## 📁 Folder structure

```
Burn The Chat/
├── README.md                     ← you are here (overview + progress)
├── Multi Agents Research/       ← raw reports from the 5 research agents (added by the owner)
├── docs/
│   ├── hackathon/rules.md        ← tracks, rules, judging, submission checklist
│   └── sponsors/
│       ├── monid.md              ← what Monid is, API, award rules
│       └── nebius.md             ← credits
├── research/
│   ├── research-prompt.md        ← the prompt given to every research agent
│   └── synthesis/
│       ├── problems.md           ← combined problem list (who found what)
│       ├── ideas.md              ← combined idea list (who proposed what)
│       └── final-decision.md     ← chosen idea + reasoning
├── app/                          ← source code (after the idea is chosen)
└── assets/demo/                  ← demo video, screenshots
```

---

## 📊 Research progress

| # | Agent | Report | Problems found | Ideas | Status |
|---|---|---|---|---|---|
| 1 | Agent 1 (ChatGPT, handoff ZIP) | [Agent-1](Multi%20Agents%20Research/Agent-1/burn_the_chat_research/) | 12 (P1–P12) | SignalDesk ⭐, TrustLens, OpportunityOS | ✅ Logged + sources verified |
| 2 | Agent 2 (ChatGPT, research pack, SHA-256 OK) | [Agent-2](Multi%20Agents%20Research/Agent-2/Burn_The_Chat_Research_Pack/) | 5 new (P13–P17) | OpportunityOS ⭐, Repo Command, Civic Pulse | ✅ Logged + sources verified |
| 3 | Agent 3 (ChatGPT, deep research final) | [Agent-3](Multi%20Agents%20Research/Agent-3/Burn_The_Chat_Deep_Research_2026/) | 9 new (P18–P26), 6 OpenUI issues ✔ | SignalOS ⭐, TripRescue, JobPilot | ✅ Logged + sources verified |
| 4 | Agent 4 (deep research pack v2) | [Agent-4](Multi%20Agents%20Research/Agent-4/) | 11 new (P27–P37), first Monid GitHub issues ✔ | SignalRoom ⭐, DealDesk, ToolLens | ✅ Logged + verified (4 API route errors flagged) |
| 5 | Agent 5 (strategy pack) | [Agent-5](Multi%20Agents%20Research/Agent-5/) | 8 new (P38–P45) | TrendForge Studio ⭐, MonidPilot, SignalWarRoom | ✅ Logged + verified (all 9 media/commerce providers exist) |

Combined results: [problems](research/synthesis/problems.md) · [ideas](research/synthesis/ideas.md) · [final decision](research/synthesis/final-decision.md)

---

## ✅ Roadmap
- [x] Learn the hackathon rules and choose the track
- [x] Write the research prompt
- [x] Collect 5 research reports (all sources spot-checked by Claude)
- [x] Combine them and choose the final idea (**TrendForge Studio**)
- [x] Run 3-agent plan review & lock Final Plan v2 (`docs/plan/final-plan.md`)
- [x] Build the app (4 parallel subagents + Phase 2 integration + production build verified)
- [ ] Polish, record the demo video, post on X/LinkedIn
- [ ] Submit (select Application + Best Use of Monid + Leaderboard)


---

## 🏗️ Architecture

![TrendForge Studio Architecture](docs/architecture.svg)

## 🔍 Transparency Notice
- **Live vs. Cached Data:** Every Monid call records its `runId`, `providerResponse.httpStatus`, region, capture timestamp, and freshness badge (`Live` / `Cached` / `Stale` / `Unavailable`). Cached runs are never labeled as Live.
- **Estimated vs. Settled Cost:** Pre-flight catalog estimates (`inspect`) and post-run actual settled costs are tracked separately in the Monid Penny-Meter. Provider errors (4xx/5xx) settle at `$0`.
- **Deterministic Math & Grounding:** All landed-cost, contribution margin, break-even ROAS, and Base/Upside/Downside stress scenarios run deterministically (`POST /api/margin`, `0 LLM tokens`). LLM responses in OpenUI Renderer are checked by a 5% numeric grounding validator (`#959`).
