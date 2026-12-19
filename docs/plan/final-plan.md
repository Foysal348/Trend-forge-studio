# TrendForge Studio: Final Build Plan (v2 — Complete & Locked)

**Goal:** win the Application track (MacBook Pro M5 Max) and Best Use of Monid ($1,500), and compete for Hottest Build.
**Deadline:** Dec 20, 11:59 PM PT, which is **Dec 21, 1:59 PM Bangladesh time**. Submit by **Dec 21, 10:00 AM BDT** to keep a buffer.
**Basis:** Original v1 plan (nothing dropped) + verified additions from the 3 independent plan-review packs (`research/plan-review/Reviewer-1..3`) + live Monid test (`research/synthesis/monid-live-test.md`).

---

## 1. Product
One sentence: *type a product niche, see where it sells and what it costs to source, verify exact product matches, stress-test true landed margin with zero-LLM sliders, track changes on a watchlist, and get ready-made ad creatives (image + voice + video), all from live data.*

**Human story (for the demo and votes):** a small seller with $500 and no market research team avoids buying a viral "trap" product (pack mismatch + PPC erasing margin), finds a truly profitable product, tracks it, and launches an ad in minutes.

| # | Screen | What it shows (v1 Core + Review Additions) | Data (Monid) |
|---|---|---|---|
| 1 | **Opportunity Radar** | The niche's demand on TikTok Shop and Amazon, Reddit buzz and complaints, and a "heat score" gauge. **+ Added:** region, capture timestamp, sample count, `Live`/`Cached`/`Stale`/`Unavailable` freshness badges, and transparent score rationale (never calling lifetime `sold_info` weekly growth). | `scrapecreators /tiktok-shop/search`, `dataforseo /amazon/products`, `sft /free/reddit/search` |
| 2 | **Arbitrage Matrix** | A table of products: sale price on TikTok and Amazon vs. 1688 source price with MOQ, plus the gap. **+ Added:** Product Identity & Pack-Size Matcher (`MATCH_CONFIRMED`, `MATCH_POSSIBLE`, `NOT_COMPARABLE`), unit-price normalization, separate **"Needs Review"** bucket for mismatches, and `Unknown` (never `$0`) for missing prices. | Above plus `mrscraper /1688/category` |
| 3 | **Margin Simulator** | Sliders for shipping, fees, ad cost and units, with live profit, ROI and breakeven. Runs with no LLM, using `Query()`. **+ Added:** True Landed Cost inputs (`duty/tariff`, `prep/packaging`, `return rate`, `MOQ / Cash Tied Up`), **Base / Upside / Downside** stress scenarios, and clear tags for *Observed* vs *User Assumption* vs *Estimated*. | Cached run data only (`POST /api/margin`, 0 LLM tokens) |
| 4 | **Creative Studio** | An ad image, voiceover and short video built from the product's real selling points and buyer complaints. **+ Added:** Economics-Gate badge (warns if margin is negative), evidence-bound Ad Brief (hooks + allowed/avoid claims), pre-run cost estimate + approval before paid media, and immediate durable storage download (handles expiring links & Monid `#170`). | MiniMax image, ElevenLabs voice, HeyGen video (via Monid) |
| 5 | **Watchlist & Snapshot Diff** *(+ Added — P12 restored)* | Save any validated SKU with an immutable dated snapshot (price, sold count, margin, timestamp). Click **"Refresh Snapshot"** to pull live Monid data and display **Before → After delta badges** (never showing empty/stale as "no change"). | Selected verified endpoints via `/api/watchlist/[id]/refresh` |

**Always visible:**
- Pre-flight cost & health card + run budget cap (`maxCost` → `BLOCKED`).
- Cost receipt for every Monid call: provider, endpoint, `runId`, `providerResponse.httpStatus`, elapsed time, and **separate Estimated vs Actual Settled Cost** (handles `PER_CALL`, `PER_RESULT`, `PER_TOKEN`, `PER_SECOND`).
- Source links (the evidence panel, rendered as structured React components with `https://` sanitization).

---

## 2. Technical Architecture
- **Stack:** Next.js (App Router) + `@openuidev/react-lang` + `@openuidev/react-ui` + `@openuidev/lang-core`, scaffolded with `npx @openuidev/cli@latest create` in `app/`. **+ Added:** pin exact OpenUI package versions in `package.json`.
- **LLM:** Thesys gateway `https://api.thesys.dev/v1` (OpenAI-compatible). Main model `anthropic/claude-fable-5.2` (verify live slug at scaffold time), with a `:free` model as fallback. LLM does intent parsing, synthesis & creative copy — never arithmetic truth.
- **Server routes (they hold the keys; `toolProvider` runs in the browser):**
  - `POST /api/chat`: streams OpenUI Lang (with whitespace/NBSP/fence/commentary sanitizer).
  - `POST /api/monid/preflight` *(+ Added)*: live `discover`/`inspect` to get exact schema, pricing model, health & p50/p95 latency before spending.
  - `POST /api/monid/run`: whitelist of endpoints, strict `inspect` schema validation (PR `#424`), `maxCost` cap (`BLOCKED`), composite cache key (`provider+endpoint+query+region+currency`), persists `runId` before returning.
  - `GET /api/monid/run/[id]`: polls with bounded backoff on unrecognized statuses (PR `#423`). Checks both `status` and `providerResponse.httpStatus`. Defensive `price.amount.value` parser (`#109`).
  - `GET /api/monid/wallet`: balance for the header.
  - `POST /api/margin`: pure deterministic landed-cost, contribution, break-even & Base/Upside/Downside math (no LLM, with unit tests).
  - `GET/POST /api/watchlist` & `POST /api/watchlist/[id]/refresh` *(+ Added)*: persisted SKU snapshots + before/after delta computation.
  - `POST /api/creative/generate` *(+ Added)*: generates ad brief + runs MiniMax/ElevenLabs/HeyGen via Monid and immediately persists returned media assets locally.
- **Monid rules:** input goes in `input.queryParams` / `input.body` exactly as `inspect` gives it. Amazon needs `location_name` plus `language_name`. Cache each run's result by composite key so the demo is instant on repeat (with visible `Cached` / age badge).
- **Custom components:** `HeatScore`, `SourceCard`, `ArbitrageTable`, `MarginSliders`, `CostReceipt`, `CreativeCard`, `EvidencePanel`, `RunProgress`, **+ Added:** `WatchlistPanel`.
- **Known OpenUI bugs guarded:**
  - Original 8: `#1978`, `#1869`, `#1898`, `#1866`, `#1768`, `#959`, `#514`, `#1925`.
  - **+ Added from Reviews:** `#1940`/`#1944`/`#1945` (streaming parser redef + NBSP), `#1955` (host-side error state so render errors don't vanish on stream end), `#1962`/`#1968` (never use Markdown tables or inline `[n]` citations — structured React components only), `#1980` (cyclic ref & response size cap), `#1939` (separate date-only vs ISO timestamps).

---

## 3. Who Does What (No Shared Files)
| Owner | Area | Folders |
|---|---|---|
| **Claude Code** | `git init`, scaffold, Monid gateway + preflight/run/poll/cache, server routes (`/api/monid/*`, `/api/margin`, `/api/watchlist/*`, `/api/creative/*`, `/api/chat`), system prompt, data shaping + identity matcher | `app/src/app/api/**`, `app/src/lib/**` |
| **Antigravity** | All 9 custom components, dark theme styling, animation, streaming skeletons, loading/error/stale states, mobile & keyboard QA | `app/src/components/**`, `app/src/styles/**`, `app/src/app/page.tsx` |
| Shared contract | Component prop & API types, written first | `app/src/types/**` (edit only by agreement) |
| **User** | Monid top-up ($10–$20), Nebius email verify, demo recording, X/LinkedIn posts, submission | – |

---

## 4. Updated Timeline (Bangladesh Time — ~43h to Buffer)
| When (BDT) | Milestone |
|---|---|
| **Dec 19, afternoon (2:30–6:00 PM)** | `git init`, `app/` scaffold (pinned versions), `app/src/types/**` contract, Monid gateway + all 4 live data routes + `/api/margin` + composite cache |
| **Dec 19, evening (6:00–11:00 PM)** | Screens 1, 2 & 3 rendering from live data via OpenUI (Opportunity Radar + Identity-Matched Arbitrage Matrix + Zero-LLM Landed-Cost & Downside Simulator + Cost Receipts) |
| **Dec 19, night (11:00 PM – 2:00 AM)** | Screen 5 (Watchlist + Snapshot Diff) + Screen 4 (Creative Studio: Ad Brief + MiniMax image, then ElevenLabs voice, then HeyGen video with durable asset persistence) |
| **Dec 20, morning (9:00 AM – 1:00 PM)** | Polish pass (beat Simulation Lab): skeletons, count-up numbers, smooth charts, animations, loading/error/stale states, mobile, keyboard QA, bug fixes |
| **Dec 20, afternoon (1:00–5:00 PM)** | Deploy (OpenUI deploy or Vercel), end-to-end incognito test on the live URL |
| **Dec 20, evening (5:00–10:00 PM)** | Record demo video (~60–90s), screenshots, write README and X/LinkedIn posts |
| **Dec 21, by 10:00 AM** | **Submit:** Application + Best Use of Monid + Leaderboard. Then publish & share for votes |

---

## 5. Polish Target (to Beat Simulation Lab)
- Streaming skeletons per card, never a blank screen.
- A step-by-step progress view during Monid runs ("Scanning TikTok… 17 products found").
- Numbers count up, the margin chart moves smoothly with sliders, and the heat score uses a gauge.
- Friendly errors with a retry and a cached fallback (persisted host-side so errors don't vanish on stream end).
- Explicit visual states for `Live`, `Cached`, `Stale`, `Unavailable`, `Unknown` price, and `NOT_COMPARABLE` matches.
- One consistent dark theme with a clear accent colour. Works on mobile and keyboard-navigable.

---

## 6. Risks and Fallbacks
| Risk | Fallback |
|---|---|
| Amazon call takes ~57 s | Run in parallel, show the other 3 sources first, cache results |
| Wallet is $0.99 | User tops up $10–$20 before Creative Studio media testing |
| Video generation fails, is slow, or hits Monid `#170` | Show Ad Brief + MiniMax image + ElevenLabs voiceover; play a clearly labeled cached video fallback; persist all returned assets locally |
| An OpenUI bug blocks a feature | Plain React fallback for that component + last-valid-screen guard |
| Gateway limit (3,000 calls/month) | Cache, plus a `:free` model fallback |
| A provider is degraded or rejects undeclared params | Check live `inspect` schema/health and switch to an alternative endpoint via `discover` |
| Duplicate paid runs on browser timeout | Persist `runId` before polling; check status before retrying |

---

## 7. Demo and Submission
- **Video (~1–2 min):** the seller's problem (10 s) → niche goes in & Radar streams live with pre-flight cost (20 s) → Arbitrage Matrix catches a pack-size mismatch (`NOT_COMPARABLE`) & highlights the `MATCH_CONFIRMED` SKU (15 s) → sliding landed-cost & downside margin with **0 LLM tokens** (15 s) → Watchlist snapshot diff (10 s) → Economics-gated Creative Studio generating ad image, voice & video from real Reddit complaints (20 s) → Cost Receipt Drawer showing estimated vs actual settled cost in cents (10 s).
- **Posts:** an X thread and a LinkedIn post with the video and live link, tagging `@openuidev` and Monid.
- **Checklist:**
  - Live URL (incognito-tested)
  - Public repo, with no `.env` / `.env.local` files
  - README with screenshots
  - Monid use (`discover`/`inspect`/`run` + settled cost receipts) clearly shown in the video
  - All three entries selected (Application, Best Use of Monid, Leaderboard)

---

## 8. Problem Coverage (P1–P45 + New Review Findings N-items)
- **Solved as product features (9):** P6 (discover→inspect→run hidden behind one niche search), P10 (raw data becomes decision screens), P11 (evidence panel with source links, freshness, region & timestamps), **P12 (Watchlist with dated snapshots & before/after diffs — restored)**, P37 (screens instead of walls of text), P42 (margin simulator uses `Query()`, no LLM per click), P43 (endpoint whitelist, `maxCost`, estimated vs actual cost receipts), P44 (a no-code consumer UI on top of Monid), P45 (TikTok × Amazon × 1688 × Reddit triangulation + **Product Identity/Pack-Size Matcher + True Landed Cost**).
- **Handled inside our app with guards (15 + new review guards):** P7 (check both status fields + PR `#423` bounded polling), P8 (live `inspect` + PR `#424` strict params + `discover` fallback), P20 and P38 (sanitize text, normalize NBSP `#1945`, strip fences before render), P23 (friendly 429/500 and out-of-credit message), P24 (`onError`, host-side error state `#1955`, retry, cached fallback), P27 (system prompt forbids invented data; only Monid data), P28 and P40 (media passed as durable persisted URLs + Monid `#170` guard), P29 and P39 (sliders as custom components with own state), P30 (only http/https links), P32 (read `price.amount.value`), P33 (persist `runId` before polling; recover after timeout), P41 and P2 (small custom library, short prompt, `#1980` cyclic-ref cap), plus `#1962`/`#1968` (no Markdown tables / inline citations) and `#1939` (separate date vs timestamp).
- **Partly covered (4):** P3 (host-side timer for run progress & freshness age), P18 (stable React keys in tables), P22 (structured numbered sources in EvidencePanel), P31 (show catalog estimate vs real settled charge from each run).
- **Not covered (17):** Frameworks we don't use (P1, P4, P5, P21); solved upstream / Monid's job (P14, P34, P35, P36, P9); other product ideas (P13, P15, P16, P17, P25, P26); not used (P19, no DatePicker).
