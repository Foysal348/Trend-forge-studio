# 🔥 TrendForge Studio

> **Type a niche. See the money.**  
> Live e-commerce arbitrage radar, **0-LLM deterministic margin stress-testing**, and an **OpenUI** decision & ad studio — powered by **Monid** (`Discover → Inspect → Run`) for the **OpenUI "Burn The Chat" Buildathon** (`Application Track` + `Best Use of Monid`).

[![Live App](https://img.shields.io/badge/Live_App-Open_Directly-ff6b2c?style=for-the-badge)](https://trend-forge-studio-eta.vercel.app)
[![Demo Video](https://img.shields.io/badge/60s_Demo-YouTube-ef4444?style=for-the-badge)](https://www.youtube.com/watch?v=fS5VsmkC-qw)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)
[![Tests](https://img.shields.io/badge/Margin_Engine_Tests-26%2F26_Passing-06b6d4?style=for-the-badge)](app/src/lib/margin/engine.test.mjs)

---

## ⚡ 15-Second Judge Quickstart

- **60-Second Demo Video (YouTube):** https://www.youtube.com/watch?v=fS5VsmkC-qw
1. **Open the Live App:** https://trend-forge-studio-eta.vercel.app — opens **directly into the live workspace** (no login screen, no passcode, no API key required).
2. Click **`Scan "portable blender"`** to watch 1 Monid key run **4 live data sources** (`TikTok Shop`, `Amazon`, `1688`, `Reddit`) with a real-time **Penny-Meter** (`$0.05/run` sandbox cap) and **SHA-256 Audit Receipts**.
3. Switch to **Match & Arbitrage** (see `MATCH_CONFIRMED` vs `NOT_COMPARABLE` pack-size trap guard), drag sliders in **Margin Simulator (`0 LLM Tokens`)**, and click **Ask OpenUI (`Ctrl+K`)** to trigger live workspace actions (`Save selected SKU`, `Stress-Test in Margin Lab`, `Open Creative Studio`).

---

## 🧠 Why This Burns The Chat

| Conventional AI Chatbot | TrendForge Studio (`OpenUI × Monid`) |
|---|---|
| Walls of ungrounded markdown text | Interactive **OpenUI Lang** decision boards (`StrategistBoard`, `DecisionBanner`, `MetricTile`, `WorkspaceAction`) |
| LLM hallucinates break-even ROAS & margins | **Zero-LLM Deterministic Margin Engine** (`0 LLM Tokens`, 26/26 unit tests, Base/Upside/Downside curves) |
| 5+ separate `$100/mo` SaaS subscriptions | **1 Monid API Key** routing TikTok Shop, Amazon, 1688, Reddit, MiniMax Image, ElevenLabs Voice & Video |
| Hidden API costs & unverified claims | Live **Monid Penny-Meter** (`Estimated vs Settled`, Run IDs, `LIVE vs CACHED` badges, SHA-256 Audit JSON) |
| Passive chat replies | 3 clickable **OpenUI `onAction` mutations** directly controlling Watchlist, Margin Lab, and Creative Studio |

---

## 🏗️ System Architecture

![TrendForge Studio Architecture](docs/architecture.svg)

- **OpenUI Layer (`@openuidev/react-lang`, `@openuidev/lang-core`, `@openuidev/react-ui`):**
  - Custom Zod v4 component library & actions: [`app/src/lib/openui-library.tsx`](app/src/lib/openui-library.tsx)
  - Progressive streaming `<Renderer />` + `Ask OpenUI · Ctrl+K` drawer: [`app/src/components/strategist/OpenUIStrategist.tsx`](app/src/components/strategist/OpenUIStrategist.tsx), [`app/src/components/strategist/OpenUICommandDrawer.tsx`](app/src/components/strategist/OpenUICommandDrawer.tsx)
  - 5% Numeric Grounding Validator & Output Sanitizer: [`app/src/lib/openui-server/grounding.ts`](app/src/lib/openui-server/grounding.ts), [`app/src/lib/openui-server/sanitizer.ts`](app/src/lib/openui-server/sanitizer.ts)
- **Monid Layer (`https://api.monid.ai` — `Discover → Inspect → Run`):**
  - Two-wave parallel orchestrator + `providerResponse.httpStatus` & `status === "BLOCKED"` guards: [`app/src/lib/monid/client.ts`](app/src/lib/monid/client.ts), [`app/src/app/api/monid/run/route.ts`](app/src/app/api/monid/run/route.ts)
  - SHA-256 hash-chained receipt ledger & quota reservation: [`app/src/lib/security/quota.mjs`](app/src/lib/security/quota.mjs)
- **Zero-LLM Margin Engine & Identity Matcher:**
  - Deterministic landed cost, return drag, break-even ROAS singularity guards & 26 unit tests: [`app/src/lib/margin/engine.ts`](app/src/lib/margin/engine.ts), [`app/src/lib/margin/engine.test.mjs`](app/src/lib/margin/engine.test.mjs)
  - Pack-size & SKU identity guard (`MATCH_CONFIRMED` vs `NOT_COMPARABLE`): [`app/src/lib/matcher/identity-matcher.ts`](app/src/lib/matcher/identity-matcher.ts)

---

## 🛡️ Live vs. Judge Sandbox Guardrails

| Module | Local / Owner Mode | Public Judge Sandbox (1-Click) |
|---|---|---|
| **Opportunity Radar (Monid 4 Sources)** | Live `Discover → Inspect → Run` | Live + cached, strictly capped at **`$0.05/run`** |
| **Match & Arbitrage Matrix** | Full pack-size & identity guard | Unlimited |
| **0-LLM Margin Simulator** | 100% deterministic TypeScript | Unlimited (`0 LLM Tokens`) |
| **OpenUI Live Renderer & `Ctrl+K`** | Streaming + 3 `onAction` mutations | Live streaming + 3 `onAction` mutations |
| **Watchlist & Snapshot Diff** | Persistent dated snapshots | Isolated demo workspace |
| **Creative Studio** | Grounded Brief + MiniMax / ElevenLabs / Video | Unlimited Free Grounded Briefs (paid media requires Owner Unlock) |

---

## 💻 Local Setup (< 2 Minutes)

```bash
git clone https://github.com/Foysal348/Trend-forge-studio.git
cd Trend-forge-studio/app
npm ci
```

Create `app/.env.local` (never commit secrets):

```env
MONID_API_KEY=monid_live_...
THESYS_API_KEY=sk-th-...
```

Run tests, build, and start locally:

```bash
npm test          # 26/26 Zero-LLM Margin Engine unit tests
npm run typecheck # TypeScript strict check (0 errors)
npm run lint      # ESLint (0 errors)
npm run build     # Next.js 16 production build
npm run dev       # http://localhost:3000 (auto-bypasses AccessGate locally)
```

---

## 📂 Repository Map & Docs

- `app/` — Next.js 16 + React 19 + TypeScript application source code
- `docs/plan/final-plan.md` — Locked product & technical architecture spec
- `docs/DEMO_SCRIPT.md` — YouTube demo script, chapters, and metadata
- `docs/audit/` — Independent security, QA, and production readiness audits
- `research/` — Problem synthesis & decision logs

## 📄 License

[MIT License](LICENSE) © 2026 Foysal (`Foysal348`)
