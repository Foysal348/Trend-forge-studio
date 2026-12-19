# Combined Idea List

| # | Idea | Proposed by | Problem solved | Monid use | Usefulness / Fit / Polish (agent's estimate) | Agent score | Notes |
|---|---|---|---|---|---|---|---|
| I1 | **SignalDesk**: live situational intelligence. Public signals become an evidence-backed map, timeline and "What Changed?" view | A1 (#1), A2 (scored 36) | P10, P11, P12, P17 | News/web, social, weather, maps, scraping | 5 / 5 / 4 | A1 39 · A2 36 | A2 marked it lower on originality |
| I2 | **TrustLens**: investigate a URL, seller, job offer or business with public evidence | A1 | P10, P11 | Web search, scraping, enrichment, contact verification | 5 / 5 / 5 | A1 38 | Shareable; risk of false accusations |
| I3 | **OpportunityOS**: job/career command center (feed → compare → fit/gap → kanban → weekly review) | A1, **A2 (#1)** | P12, P15 | ✔ `wellfound /search_jobs` $0.03, `/get_trending_jobs` $0.01, `litescrape /google/jobs` $0.00015, `web3.career /search_jobs` $0.01 | 5 / 5 / 4–5 | A1 38 · A2 39 | **Proposed by 2 agents.** A2 narrowed it to jobs only: grants/tenders not in Monid (`q=tenders` → 0 ✔) |
| I4 | **Repo Command**: GitHub repo ops cockpit (activity, issue triage, PR review, release readiness) | A2 (#2) | P16 | ✔ `api.kadec0.xyz /v1/github` $0.02, `litescrape /github/search`, `/repository`, `/user` $0.00015 | 5 / 5 / 4–5 | A2 37 | Lowest data-safety risk. Developer audience only |
| I5 | **Civic Pulse**: local situation map (weather + reports + advisories) | A2 (#3) | P17 | ✔ `accuweather /get_weather` $0.05, weather-underground, Bing/Google Maps | 5 / 5 / 3–4 | A2 38 | Close to SignalDesk. No official emergency feeds in Monid |
| I6 | **SignalOS**: evidence engine for "what to build next". Mines Reddit/HN/web/GitHub complaints → problem clusters → evidence room → opportunity score → validation experiment | **A3 (#1)** | P25, P11, P22 | ✔ Hacker News: `litescrape /hackernews/stories` $0.00015, `AnyAPI /hackernews.search` $0.0015; ✔ Tavily `/search` $0.008, `/extract`, `/research`; Reddit (cookbook-proven); GitHub | 5 / 5 / 4.5 | A3 39 | Meta fit: this is exactly the kind of research we are doing right now. Risk: becoming "a report generator" |
| I7 | **TripRescue**: travel disruption recovery (ripple-effect graph, 3 recovery plans, approval before rebooking) | A3 (#2) | P26 | Weather ✔ (AccuWeather); flights/booking **not verified** | 5 / 5 / 5 | A3 38 | ⚠️ Close to the cookbook trip planner; flight data unverified |
| I3b | **JobPilot** (= OpportunityOS) | A3 (#3) | P15 | Job endpoints ✔ | 5 / 5 / 4.5 | A3 37 | Now proposed by **all 3 agents**; A3 flags it as a crowded market |
| I8 | **SignalRoom**: zero-chat competitor/market war room (pick "Stripe vs Adyen" → cost-preview blueprint → dashboard → click a chart spike → root-cause evidence) | **A4 (#1)** | P37, P27 | Exa ✔ (`/search` tiered $0.004), Apify tweet scraper, Reddit, `litescrape /github/issues` ✔ $0.00015 | 5 / 5 / 4.5 | A4 39 | **Pre-flight cost slider (Fast ↔ Deep)** and click-any-number-to-see-the-source are strong ideas. Close to SignalOS (A3) |
| I9 | **DealDesk**: opportunity radar for freelancers/job seekers with Kanban + one-click outreach via Monid agent email | A4 (#2) | P37, P9 | AgentMail ✔ in catalog, Exa | 5 / 5 / 4.5 | A4 38 | Another opportunity/career variant (A1, A2, A3 also proposed one) |
| I10 | **ToolLens**: flight recorder and cost debugger for Monid + OpenUI agents (price-drift matrix, run replay, grounding auditor) | A4 (#3) | P27, P28, P29, P31, P32, P33, P35 (**all L1**) | discover/inspect/run/runs/wallet | 4.5 / 5 / 4.5 | A4 37 | **The only idea built on real L1 user complaints from both sponsors.** Developer audience |
| I11 | **TrendForge Studio**: product niche/viral link → TikTok Shop × Amazon × 1688 × Reddit arbitrage matrix → zero-LLM margin simulator (sliders) → one-click AI ad creatives (image + voice + avatar video) | **A5 (#1)** | P44, P45, P42, P27, P40 | ✔ TikTok Shop (MrScraper $0.001, ScrapeCreators $0.00188), ✔ Amazon (Litescrape $0.00015), ✔ 1688 (MrScraper/EveryInfra), ✔ Reddit, ✔ MiniMax image $0.0035, ✔ ElevenLabs TTS $0.04/1k chars, ✔ HeyGen video $0.02/s | 5 / 5 / 5 | A5 39 | **Unique:** the only idea using Monid's data + generative media from one wallet. Very viral demo. Risk: video latency, 7 providers |
| I12 | **MonidPilot**: visual cost-guarded tool router; route & cost arena; compiles a live OpenUI app; failover | A5 (#2) | P43, P31, P9 | discover/inspect/run + Litescrape, Apollo, Exa, Ahrefs ✔ | 5 / 5 / 4.5 | A5 38 | Same family as ToolLens (A4). Developer audience |
| I13 | **SignalWarRoom**: company/competitor war room with Apollo, Ahrefs, Exa, Polymarket, LinkedIn; contradiction radar; audio brief | A5 (#3) | P45, P27 | ✔ Apollo $0.026, Ahrefs ~$0.013–0.028, Polymarket (blockrun.ai $0.0085), Exa | 5 / 5 / 4.5 | A5 37 | **4th agent with a "war room" idea** (A3, A4, A5 + A1 variant) |

Other candidates scored but not picked:
- A1: LaunchPulse (37), SupplyShield (37), Personal Finance (36), TravelRescue (35), Community Resource Navigator (35), ResearchOS (34), CreatorRadar (34)
- A2: SupplyWatch (37), Career Mission Control (37), Security Command (37), Research Navigator (34), Founder Radar (34), Creator Intelligence (33), Personal Admin OS (33), Local Business Radar (32)

## Each agent's final pick
| Agent | Final pick | Reason |
|---|---|---|
| A1 | SignalDesk | Most visual demo, central multi-provider Monid use, watchlist return loop. Fallback: TrustLens |
| A2 | OpportunityOS (jobs-first) | Real job endpoints confirmed in the Monid registry, strong repeat use, low safety risk. Fallback: Repo Command |
| A5 | TrendForge Studio | Most viral, uses Monid's data + media from one wallet, zero-LLM sliders. Alt: MonidPilot (submit as a 2nd entry) |
| A4 | SignalRoom | Zero chat + cost-transparent Monid + broad audience. Alt: DealDesk |
| A3 | SignalOS | Monid is central (multi-source research), evidence-first UI, daily/weekly return, strong story. Alt: TripRescue |

## ⚠️ Crowded / avoid (verified)
- **Trip planner**: the official cookbook already has a full one (`nebius/trip-planner`, Dec 9). **Drop the trip-planner idea I suggested earlier.**
- **Other visible entries (A5, partly verified)**: Cozytopia, Bounty Desk (✔ second demo video exists), BurocracIA, Where Science Happens, RedlineBench, ECLIPSE (Monid ElevenLabs), Forkquill (Monid MiniMax), PitchPerfect, Nixsites, Repo Studio, plus renderers (Textual, LÖVE 2D, LVGL…). **No verified entry does multi-provider commerce arbitrage + media.**
- **Reddit newspaper**: the cookbook already has "The Reddit Times" (`monid/reddit-times`, Dec 14).
- **Bounty Desk** (competitor, ✔ YouTube "Bounty Desk — OpenUI Buildathon Demo (Live Monid Run, 61s)"): GitHub issues + discover → inspect → run with a hard USD cap. **Visible cost and the Monid flow are already being shown, so we must go further.**
- **"Fix OpenUI reliability" tools**: already solved by OpenUI Reliability + Autofix + Review.

## Useful technical points (keep regardless of idea)
- A1+A2: Show **discover → inspect → run** visibly in the demo, with provider, price and run ID.
- A1+A2: `status: COMPLETED` does not mean the provider succeeded. Check `providerResponse.httpStatus`. Async runs return 202 + runId, then poll.
- A2: Public registry, no key needed: `https://api.monid.ai/public/v1/endpoints?q=...` (useful for picking endpoints).
- A2: Prices can be PER_RESULT, tiered or flat-fee. Track actual billing.
- A1+A2: Monid key server-side only; budget guard; never hardcode endpoints without inspecting them.
- A3: Build a narrow, typed component library (EvidenceCard, SourceBadge, CostPreview, RunStatus, ApprovalPanel…) so the model cannot invent props.
- A3: Keep the last valid UI as a fallback; test keyboard access and restoring state after reload.
- A3: OpenUI Renderer gives `onAction`, `onStateUpdate`, `initialState`, `onError`, `toolProvider`. Use them; persistence is our job.
- A4: Pre-flight cost card + hard USD cap before running; a wallet ticker during the demo.
- A4: Defensive `price.amount` parser (number OR object, monid#109).
- A4: Store `runId` before polling (monid#26).
- A4: Sanitize URLs (only http/https; openui#1827). Ground the prompt with sourceRunId/sourceUrl on every number (openui#959).
- A4: Two-stage streaming (fast sources first, slow scrapers fill in later) + pre-cached demo examples.
- ⚠️ **A4 errors to ignore:** `POST /v1/runs` → the real route is **`POST /v1/run`**; `/v1/wallet` → **`/v1/wallet/balance`**; `/v1/controls` and `/v1/rankings` are **not in the docs**; "Claude 3.7 Sonnet / Gemini 2.5 Flash" are outdated model names.
- A5 ✔: **OpenUI `Query()` / `Mutation()`**: "The runtime calls your tools directly, without the model." Use it for sliders, filters and refreshes, and show "0 LLM tokens" in the demo.
- A5 ✔: Monid run caps return **`BLOCKED`** instead of a surprise bill. Show this in the UI.
- A5: Server-side media adapter (works around openui#1866 / #1768) for images, audio and video.
- A5: Failover chain across providers (e.g. Litescrape → MrScraper → ScrapeCreators); "$0 billed for provider error" flash.
- ⚠️ A5 also lists unverified API paths (`/v1/discover/endpoints`, `/runs/{id}/controls`). Use only the documented ones: `/v1/discover`, `/v1/inspect`, `/v1/run`, `/v1/runs/:runId`, `/v1/wallet/balance`.
