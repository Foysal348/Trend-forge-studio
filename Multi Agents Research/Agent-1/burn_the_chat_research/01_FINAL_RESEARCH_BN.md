# Burn The Chat 2026 — Final Product Strategy Research

**As-of date:** 18 December 2026  
**Track:** Application  
**Targets:** Application prize, Best Use of Monid ($1,500), Hottest Build (most valid upvotes)  
**Research integrity:** L1 = direct OpenUI/Monid/Buildathon source; L2 = same-category product evidence; L3 = product/architecture inference. Product ideas and scoring are strategic hypotheses, not measured user research.

---

## Executive recommendation

**Final pick: SignalDesk — a live situational-intelligence workspace that turns changing public information into evidence-backed, clickable screens.**

Why:

- Application track wants an app people return to, where “the answer is the interface” and people “tap and click through it” (official Buildathon page, accessed 18 Dec 2026).
- OpenUI can render streaming generated interfaces; the current integration catalogue includes multiple agent frameworks and frontends. The opportunity is therefore not “build another OpenUI adapter,” but build a genuinely useful vertical application.
- Monid offers a runtime-discovered data-tool layer, but its own documentation says it is focused on reading/fetching data, not writing SaaS actions. SignalDesk can use Monid deeply for evidence acquisition and a separate app-owned layer for user-controlled actions.
- Maps, event cards, source evidence, timelines, comparisons, and watchlists make the interface visibly more than a chat transcript.

**Main weakness:** misinformation, duplicate reports, stale results and false confidence. Mitigate with provenance, timestamp, source independence, conflict labels, and never presenting social chatter as verified fact.

## 1. Problem discovery

### 1.1 Evidence table

| # | Product | Problem | Who | Level | Severity signal | Evidence |
|---:|---|---|---|---|---|---|
| 1 | OpenUI | CopilotKit host apps must implement OpenUI tool registration, streamed status, human input and form replay themselves | Agent/app developers | L1 | High | Issue #1100 says “Applications must currently register tools… map streaming status, handle human input, and restore submitted form state themselves.” Opened 30 Aug 2026; page still Open on 18 Dec snapshot. |
| 2 | OpenUI | Prompt bloat and multi-turn component routing/KV-cache continuity | GenUI developers | L1 | High | Issue #1867 (8 Dec 2026) reports 28,804 chars / 7,075 cl100k_base tokens for its tested library setup; contributor describes prompt bloat and cache-prefix loss. Status shown Backlog in prior direct page extraction; recheck current status. |
| 3 | OpenUI | Time-dependent UI state is not directly expressed in OpenUI Lang | App developers | L1 | Medium | Issue #1995 opened 16 Dec 2026, Backlog on 18 Dec snapshot: “A generated UI can't react to time passing.” Host-side timer workaround exists. |
| 4 | OpenUI | Developers must choose between framework-owned shell and OpenUI AgentInterface patterns | Agent developers | L1/L3 | Medium–High | Integrations docs list agent frameworks and assistant-ui; #1100 specifically says CopilotKit-owned shell + OpenUI tool rendering is a distinct integration case. |
| 5 | OpenUI | UI replay, action lifecycle, and host-specific state can fragment across integrations | Product developers | L1/L3 | High | #1100 proposes explicit form-state restore and tool-result action context; integrations page confirms several different integration surfaces. |
| 6 | Monid | Finding the right endpoint, learning schema, checking price and then running it is a multi-step operation | Agent developers | L1 | High | Monid API provides distinct `/v1/discover`, `/v1/inspect`, `/v1/run` endpoints. |
| 7 | Monid | Async jobs and provider errors need careful handling | Developers/end users | L1 | High | Run docs: async providers return HTTP 202 + run ID; lifecycle `status` and `providerResponse.httpStatus` are separate indicators. |
| 8 | Monid | Runtime endpoint availability/schema/price can change | Agent developers | L1/L3 | High | Monid says providers/endpoints are added continuously and agents should discover at runtime rather than hardcode. |
| 9 | Monid | Users need write actions in SaaS, but Monid is not positioned as a general write-action platform | App developers | L1 | High | Monid llms.txt: “Use an action platform … when you need to WRITE into SaaS apps… Monid is focused on reading and fetching data, not app actions.” |
| 10 | OpenUI + Monid | Raw tool output is not automatically a decision-ready screen | End users | L3 | High | Product inference: data discovery/execution and UI rendering are separate capabilities; the application must normalize evidence, explain uncertainty and choose the right UI. |
| 11 | OpenUI + Monid | Multi-source conflicts, freshness and source provenance need first-class UX | Decision-makers | L3 | High | Product inference from multi-provider data aggregation and asynchronous execution. |
| 12 | OpenUI + Monid | Persistent watchlists and recurring workflows require state beyond a one-off generated answer | Repeat users | L3 | High | Application-track requirement explicitly values an app people reopen tomorrow; persistent watchlists are a proposed product mechanism. |

### 1.2 Interpretation

The strongest verified problem is not that OpenUI cannot render interfaces. It can, and its integration list is already broad. The strongest product opportunity is the missing vertical workflow between external evidence acquisition and a user’s next decision.

Monid is strongest when the app must dynamically find and execute external data tools. It is weaker as a direct write-action layer; keep actions in an explicitly authorized application service or a separate action provider.

## 2. Status: solved / partial / open

| Problem | Status | What is already available | Remaining gap / workaround |
|---|---|---|---|
| OpenUI basic rendering and streaming | Solved at capability level | OpenUI Lang + renderers and documented integrations | Product still needs correct component design and robust data handling. |
| Agent framework integrations | Partially solved / broad coverage | Current integrations page lists LangGraph Platform, Google ADK, Vercel AI SDK, Mastra, Agno and more | Do not generalize; specific host integration may still be missing. |
| assistant-ui host integration | Solved/documented | Integrations page lists assistant-ui as chat frontend | Does not prove CopilotKit adapter exists. |
| CopilotKit host adapter | Open / not verified as merged | Issue #1100 remains Open in 18 Dec page snapshot; linked PR #1102 also displayed Open | App-local adapter, AG-UI/OpenUI AgentInterface, or assistant-ui are alternatives; recheck before coding. |
| Prompt bloat / dynamic routing | Partially solved | Static allowlist work and proposal in #1867 | Multi-turn cache-safe, monotonic routing proposal remains distinct; recheck issue status. |
| Timer language feature | Open / proposal stage | Issue #1995 Backlog; host-side timer component or host state workaround | Build app timers outside OpenUI Lang if needed. |
| Monid discovery | Solved at API level | `POST /v1/discover` | App must choose relevant endpoint and constrain cost. |
| Monid schema/pricing inspection | Solved at API level | `POST /v1/inspect` returns input schema, price, docs | Inspect before every new/changed endpoint use. |
| Monid execution | Solved at API level | `POST /v1/run`, `GET /v1/runs/:runId` | Async polling, retries, provider errors, UX still app responsibility. |
| Cross-provider evidence UX | Open as a product workflow | Monid returns normalized JSON per endpoint | Need source normalization, provenance, conflict resolution and confidence labels. |
| SaaS write actions | Not a Monid core promise | Monid docs point to action platforms for writes | Separate consented action layer; never claim Monid performs writes by itself. |

## 3. Competitive landscape and white space

### 3.1 Burn The Chat official requirements

Official Application track wording:

- “A real app that answers with interfaces, one people would open again tomorrow.”
- “The answer is the interface.”
- It must solve a real problem, show the right screen for the moment, and support tap/click interaction.
- Judges score Usefulness, Interface fit and Polish, 1–5 each.
- Submission requires project name, one-line description, track, repo/package link, about-one-minute demo, and a public X/LinkedIn post tagging `@openuidev` / OpenUI.

Prize mechanics on official page:

- Best Use of Monid: $1,500 cash; select the award and show Monid use in the demo.
- Hottest Build: most valid upvotes at voting close; one vote per person per build; fake votes disqualify.
- One track prize per build; Hottest Build and Best Use of Monid can be won alongside a track prize.
- First 150 accepted makers: $100 OpenUI Cloud credits each.
- Submissions close 20 Dec 2026, 11:59 PM PT; voting closes 21 Dec 2026, 11:59 PM PT; winners announced 22 Dec.

Timezone note: Pacific Time in December is PST (UTC−8); Bangladesh is UTC+6. The submission cutoff therefore converts to 21 Dec 2026, 1:59 PM Bangladesh time. Confirm on the official page immediately before submission.

### 3.2 Leaderboard limitations

The live leaderboard page could not reliably load its ranked entries in the current browser snapshot; it displayed “Couldn’t load the leaderboard” / “The leaderboard opens soon.” A prior cached scrape surfaced some names/ranks but not dependable full project descriptions. Consequently:

- Entry names/ranks may be transient.
- Product concepts already taken cannot be reliably classified from the current page snapshot.
- Do not claim any of the three concepts is unclaimed.
- Before final naming/submission, manually inspect live submissions and public posts tagged `@openuidev` / `#BurnTheChat`.

### 3.3 Current OpenUI ecosystem means some ideas are crowded

Current official integrations page lists, among others:

- Agent frameworks: LangGraph Platform, Google ADK, Vercel AI SDK, Mastra, Agno, Everruns, TrueForge, Bub.
- Chat frontends: assistant-ui and Volcengine ChatKit.
- Renderers/platforms: Slack/Teams/Discord/Telegram/WhatsApp, SwiftUI, Jetpack Compose, Angular, Lynx, React Native, Vue, Svelte, and community entries.

Implication: a generic “OpenUI + agent framework adapter” or “chat UI with charts” is less differentiated. A useful vertical application with a repeat-use loop is the better Application-track play.

### 3.4 Same-category references (L2)

| Product | Relevant pattern | Strategic lesson |
|---|---|---|
| CopilotKit / AG-UI | Bidirectional event protocol, shared app state, frontend tools, human-in-the-loop | Treat agent↔app state as a first-class system, not a chat transcript. |
| Vercel AI SDK | Tool calls and streamed UI patterns | Stream incremental results; do not wait for a monolithic final answer. |
| A2UI | Declarative UI specification / component catalog | Constrain generated UI to a known component vocabulary. |
| MCP Apps / MCP-UI | Tool-related interactive UI | Tool output can become a user-facing workflow, but needs host integration and permissions. |
| Composio / Zapier | SaaS action integrations | Use a distinct write/action layer where mutations are needed. |

### 3.5 White space

High-potential whitespace is the combination of:

1. External data discovery and execution across providers.
2. Source provenance, freshness, contradictions and uncertainty.
3. OpenUI-generated screens adapted to the current task.
4. Persistent user workspace: watchlists, saved entities, history, alerts and follow-up.
5. User-confirmed actions rather than autonomous irreversible changes.

## 4. Candidate scoring

Scale 1–5. Criteria: Problem importance (P), Reach (R), recurring return (Return), interface fit (UI), Monid depth (M), originality (O), demo wow/viral (Wow), long-term potential (L). Total /40. Scores are expert hypotheses, not measured adoption data.

| Candidate | P | R | Return | UI | M | O | Wow | L | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| SignalDesk — Live Situation Intelligence | 5 | 4 | 5 | 5 | 5 | 5 | 5 | 5 | **39** |
| TrustLens — Internet Trust Investigator | 5 | 5 | 4 | 5 | 5 | 4 | 5 | 5 | **38** |
| OpportunityOS — Personal Opportunity Radar | 5 | 5 | 5 | 5 | 5 | 4 | 4 | 5 | **38** |
| LaunchPulse — Brand Intelligence | 4 | 4 | 5 | 5 | 5 | 4 | 5 | 5 | 37 |
| SupplyShield — Procurement Intelligence | 5 | 4 | 5 | 5 | 5 | 4 | 4 | 5 | 37 |
| Personal Finance Intelligence | 5 | 5 | 5 | 5 | 4 | 3 | 4 | 5 | 36 |
| TravelRescue — Trip Disruption Manager | 5 | 4 | 3 | 5 | 5 | 4 | 5 | 4 | 35 |
| Community Resource Navigator | 5 | 4 | 4 | 5 | 4 | 4 | 5 | 4 | 35 |
| ResearchOS — Evidence Discovery | 5 | 3 | 5 | 5 | 4 | 3 | 4 | 5 | 34 |
| CreatorRadar — Creator Opportunity Finder | 4 | 4 | 5 | 5 | 5 | 3 | 4 | 4 | 34 |

Top three are intentionally different: world-state intelligence, trust investigation, and personal opportunity execution.

---

# 5. The three finalists

## IDEA 1 — SignalDesk

**Pitch:** “The live intelligence interface for a changing world.” Turn public information into an evidence-backed, geographic, time-aware workspace for a user’s selected areas, entities or topics.

### Problem and evidence

- L1 Monid documents search, scraping, social data, maps, weather and browser capabilities (Monid llms.txt, accessed 18 Dec 2026; see source register).
- L1 OpenUI issue #1995 identifies time-dependent UI state as a gap: “A generated UI can't react to time passing.” A host-side timer workaround is explicitly described.
- L3 Users currently need to cross-reference separate sources to understand an event; SignalDesk proposes a single evidence-centric workflow. This user pain hypothesis requires validation.

### Users and retention

Journalists, local operators, NGOs, field teams, researchers and people monitoring a region/topic. Return loops: saved regions, daily briefings, new evidence, incident status changes, event timelines, watchlists and alert history.

### Screen journey

1. **Intelligence Home:** active events, saved regions, new evidence, weather/context cards, “What changed since last visit?”
2. **Area Intelligence:** interactive map with event pins, filters, time slider, source overlays.
3. **Incident Detail:** event summary, source cards, timeline, first/last seen, conflicting claims and confidence rationale.
4. **Evidence Comparison:** side-by-side sources, independent corroboration, timestamps, source reliability notes.
5. **Impact View:** affected locations, trend chart, related organizations and event cluster.
6. **Watchlist Workspace:** saved regions/entities, update history, user-configured monitoring cadence and notification preferences.

OpenUI should generate the right screen for each selection: map, event cards, timeline, comparison table, chart, and a structured “confirmed / reported / conflicting / unknown” panel. Buttons should perform real app-owned actions: save watchlist, mute event, open source, export report.

### Monid integration plan

Use runtime discovery rather than hardcoding unverified provider endpoints:

- Discover web/news/grounded research endpoints for event search.
- Discover social search/scraping endpoints for public leads.
- Discover weather endpoints for contextual conditions.
- Discover maps/places endpoints for geographic context.
- Discover website scraping endpoints for official-source extraction.
- Inspect selected endpoints to get live input schema, price, docs and execution mode.
- Run selected endpoints; poll async runs and check provider HTTP status.

One documented exact example: `provider="apify"`, `endpoint="/apidojo/tweet-scraper"`; it is a docs example, not a guarantee of live catalog availability or a successful test run. Monid endpoint routes `/v1/discover`, `/v1/inspect`, `/v1/run`, `/v1/runs/:runId` are documented.

### Architecture

User selection → intent planner → Monid Discover → candidate ranking → Inspect/schema+price gate → Run → async monitor → evidence normalizer → event deduplication/correlation → LLM summary + deterministic checks → OpenUI Lang screen → persistent workspace.

- LLM: one capable reasoning model; smaller extraction/classification model optionally.
- Deterministic: canonical URL, event dedupe, timestamp normalization, geographic matching, status classification.
- State: watchlists, saved events, evidence IDs/URLs, source timestamps, last-seen snapshots, user filters.
- Storage: relational DB for entities/events; object store for raw normalized provider payloads; audit log for provider calls and user actions.
- Alerts: app-owned scheduler/queue; OpenUI UI is not the scheduler.
- Monid key remains server-side; never expose it to browser.

### Wow features

1. **What Changed?** Compare current evidence snapshot with prior snapshot.
2. **Event Time Machine:** replay event evidence by timestamp.
3. **Evidence Convergence:** show which independent sources corroborate a claim.
4. **Conflict Radar:** surface incompatible claims rather than hiding them.
5. **Geographic Impact:** map verified/claimed affected areas with confidence.
6. **Monid Cost Trail:** visible provider, endpoint, execution status and actual charge for each research run.

### Expected judging score

Usefulness 5/5; Interface fit 5/5; UX polish 4/5 = 14/15. Strong fit, but trust and source-quality handling are difficult.

### Technical risks and mitigations

- Misinformation: social posts are leads, not proof; require independent corroboration.
- Duplicate events: entity/time/location clustering and canonical event IDs.
- False certainty: separate confirmed, reported, disputed and unknown.
- Staleness: show “last checked” and source publication/update time separately.
- Async provider delays: job queue, polling backoff, partial UI state.
- API costs: cache, deduplicate, user-selectable depth, per-workspace budget caps.
- Geolocation errors: require user-confirmed region and label approximate areas.

### 60-second demo

0–5s: “What changed around this area?”  
5–12s: select region; OpenUI renders area dashboard.  
12–22s: show Monid Discover → Inspect (live schema/price) → Run and provider.  
22–32s: map and incident cards appear from actual tool outputs.  
32–43s: open event; show source evidence, timestamps and conflict.  
43–53s: click “What Changed?” and compare against prior snapshot.  
53–60s: save watchlist; show the next monitoring state.

### Why it can win

Best blend of visual demo, real multi-provider Monid use, clear interactive screens and a natural repeat-use loop. Its strongest differentiator is evidence movement over time, not just a map.

---

## IDEA 2 — TrustLens

**Pitch:** “Before you trust anything online, investigate it.” Investigate a URL, seller, business, job offer, product or message using public and permitted evidence.

### Problem and evidence

- L1 Monid lists people/company enrichment, email/phone verification, social data, scraping and web search categories (llms.txt, accessed 18 Dec 2026).
- L1 Monid distinguishes data retrieval from SaaS writes; the product should present evidence and let the user decide.
- L3 The integrated workflow—identity resolution, claim comparison, evidence graph and neutral risk explanation—is a product hypothesis, not a claim that no competitor exists.

### Users and retention

Online shoppers, job seekers, freelancers, small-business procurement teams, community moderators and researchers. Return loops: saved entities, re-investigations, reputation changes, supplier watchlists and investigation history.

### Screen journey

1. **Investigation Launcher:** select website/business/job offer/product/message; paste URL or public claim.
2. **Scope & Consent:** explain what public data will be queried; user confirms investigation scope.
3. **Live Investigation:** progress cards for domain, official site, company, contact verification and public social evidence; show Monid calls and costs.
4. **Evidence Dashboard:** identity consistency, claims, public records found, conflicting details, unknowns and timestamps.
5. **Entity Graph:** domain ↔ company ↔ public profiles ↔ published contact details; edges carry source and confidence.
6. **Decision Workspace:** “verified / inconsistent / not established”; save, export or recheck. Avoid labeling an entity fraudulent without strong evidence.

### Monid integration plan

Discover tools for public web research, website extraction, company enrichment, contact verification and social/public profile search. Inspect all candidate endpoints; display provider, schema, price, purpose and data scope. Run only those needed. Exact provider-specific endpoint paths other than the documented Apify example are **not verified**; discover them at runtime.

### Architecture

Input classifier → entity resolver → Monid discovery → price/schema review → evidence collection → normalization → claim extraction → cross-source comparison → deterministic checks → LLM explanation → OpenUI investigation UI → saved entity history.

- LLM: claim extraction, source comparison, plain-language explanation.
- Deterministic: URL canonicalization, domain match, timestamp and duplicate checks.
- State: entity IDs, source evidence, past findings, recheck preferences.
- Security: public data only unless the user has lawful authorization; minimize personal data; do not infer sensitive attributes.

### Wow features

1. **Claim vs Reality:** side-by-side business claims and evidence.
2. **Evidence Graph:** show how public records relate.
3. **Contradiction Lens:** make mismatches visible.
4. **Unknown is not fraud:** explicit missing-evidence state.
5. **Investigation Time Machine:** compare old and new evidence.
6. **Cost-per-investigation:** transparent Monid endpoint and charge ledger.

### Expected judging score

Usefulness 5/5; Interface fit 5/5; UX polish 5/5 = 15/15 potential. This is a target estimate; reputational and false-positive risks make polish hard.

### Risks and mitigations

False positives → neutral labels and evidence thresholds.  
Entity collisions → canonical IDs and multiple matching attributes.  
Privacy → data minimization, retention limits, no sensitive inference.  
Source bias → show provenance and date.  
Defamation risk → do not call a company a scammer based on weak signals; report “not established” where evidence is insufficient.

### 60-second demo

0–5s paste a job offer or seller URL.  
5–15s select public investigation scope.  
15–25s show Monid Discover/Inspect/Run with provider names and prices.  
25–38s show extracted claims and independent evidence.  
38–48s reveal contradictions in entity graph.  
48–56s show neutral assessment and unknowns.  
56–60s save for recheck.

### Why it can win

The value is instantly understandable and shareable. A before/after investigation is a strong public demo. It has a clear ethical line: evidence-based caution, not an automated accusation engine.

---

## IDEA 3 — OpportunityOS

**Pitch:** “Every opportunity that matters, discovered and organized for you.” A personal opportunity intelligence system for jobs, PhD positions, scholarships, grants, fellowships and competitions.

### Problem and evidence

- L1 Monid lists jobs/hiring/compensation, people/company enrichment and website scraping categories (llms.txt, accessed 18 Dec 2026).
- L1 Monid supports discovery, inspection, run and asynchronous results.
- L3 Opportunity matching, deadline normalization and application pipeline are product hypotheses. The existence of data endpoints does not guarantee complete or current listings.

### Users and retention

Students, PhD applicants, researchers, software/AI engineers, founders, freelancers and competition participants. Return loops: daily discovery, weekly digest, saved searches, deadline reminders, application pipeline, document readiness and changed eligibility/deadline alerts.

### Screen journey

1. **Profile Setup:** education, skills, research interests, preferred country, funding, work mode and goals.
2. **Opportunity Radar:** jobs, PhD, scholarships, grants, fellowships, competitions; filters for deadline, funding, geography and eligibility.
3. **Opportunity Detail:** official description, funding, deadline, eligibility, source URL, last verified date and required documents.
4. **Eligibility Breakdown:** met / missing / unknown requirements with source evidence; never invent qualifications.
5. **Application Workspace:** kanban stages: Discovered, Researching, Eligible, Preparing, Submitted, Interview, Complete.
6. **Deadline Calendar:** timeline, conflicts, preparation tasks and user-controlled reminders.

### Monid integration plan

Discover job search/posting endpoints, company enrichment and scraping/extraction tools. Discover grant/scholarship/competition information via web search and scraping endpoints. Inspect price/schema and run selected tools. Verify each opportunity against its official source URL. Exact job provider endpoint paths are **not verified** in this research; do not hardcode them.

### Architecture

Profile → query planner → Monid Discover → inspect/price gate → run → normalize → deduplicate → official-source verification → eligibility rules engine → LLM explanation → OpenUI opportunity screens → persistent pipeline/calendar.

- LLM: extract criteria, summarize descriptions, explain profile match.
- Deterministic: deadline/timezone parsing, eligibility booleans where explicit, duplicate detection, stage tracking.
- State: profile, saved listings, application status, source snapshots, documents, reminders.
- Actions: user-controlled tasks/calendar events through authorized integrations; Monid should not be described as the write mechanism.

### Wow features

1. **Eligibility Autopsy:** met/missing/unknown with proof.
2. **Deadline Collision Detector:** overlapping deadlines.
3. **Opportunity Graph:** organization, supervisor, topic and funding connections.
4. **Application Readiness Meter:** document checklist.
5. **Freshness Watch:** recheck official source before deadline.
6. **Why not eligible?:** clear skill/qualification gap explanation.

### Expected judging score

Usefulness 5/5; Interface fit 5/5; UX polish 4/5 = 14/15. Strong repeat-use potential; freshness and completeness are hard.

### Risks and mitigations

Expired listing → official URL recheck.  
False eligibility → met/missing/unknown with exact evidence.  
Duplicate listings → canonical URL and organization/title matching.  
Wrong time zone → store original timezone and normalized UTC.  
Incomplete catalog → label source coverage limitations.  
Personal document privacy → encryption, user-controlled upload and retention.

### 60-second demo

0–6s set a profile and interest.  
6–16s show Monid Discover → Inspect → Run.  
16–28s show actual opportunities from external sources.  
28–38s click an opportunity and show eligibility evidence.  
38–48s add to pipeline; OpenUI generates kanban.  
48–56s show deadline calendar and collision warning.  
56–60s save search and show next digest.

### Why it can win

It has the strongest recurring-use logic and a broad audience. Its demo is less visually dramatic than SignalDesk but the value is immediately practical.

---

## 6. Final pick and trade-off

| Prize objective | SignalDesk | TrustLens | OpportunityOS |
|---|---|---|---|
| Application track | Very strong | Very strong | Very strong |
| Best Use of Monid | Very strong | Very strong | Strong |
| Hottest Build visual/demo appeal | Very strong | Very strong | Strong |
| Repeat use | High | Medium–high | Very high |
| Main risk | Data reliability | False accusations/privacy | Freshness/eligibility accuracy |

**Recommendation: SignalDesk.** It combines a visible map, live data, provider orchestration, evidence comparison, timelines and saved watchlists. It is easy to explain in a 60-second video and gives Monid a central role.

However, if the team cannot build reliable source corroboration, TrustLens is a safer tightly-scoped demo if constrained to a single type of investigation. If a dependable daily feed and deadline source is already available, OpportunityOS may have the strongest long-term retention.

## 7. What not to do

- Do not build a generic chat assistant with a few cards.
- Do not hardcode undocumented Monid endpoint paths.
- Do not treat `status: COMPLETED` as proof of provider success; inspect `providerResponse.httpStatus`.
- Do not claim Monid handles SaaS write actions.
- Do not expose Monid API keys in the browser.
- Do not fabricate tool calls, provider results, upvotes, or “live” data.
- Do not make claims about competitors’ projects without opening their demo/repo.
- Do not present AI confidence as factual verification.
- Do not create an alert loop that spams users; let users choose watchlists and cadence.

## 8. Sources

See `03_SOURCE_REGISTER.md` for dated quotes and source-specific evidence. The source register distinguishes publication dates from access dates and marks unavailable social/leaderboard evidence as not verified.
