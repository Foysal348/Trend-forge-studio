# 03 — Three Application Concepts (updated after live Monid catalogue check)

## Concept 1 — OPPORTUNITY OS (recommended)

**Pitch:** A job and career opportunity command center that discovers relevant roles, explains fit with evidence, compares options and manages every application to completion.

### Why this version, not the broad grants/tenders version?

Live Monid registry confirms:
- `wellfound /search_jobs`
- `wellfound /get_trending_jobs`
- `litescrape /google/jobs`
- `web3.career /search_jobs`

But `q=tenders` returned zero; `q=grants` yielded irrelevant false positives. So start with job/career opportunity intelligence. Add grants/fellowships only after separate source verification.

### Target users and retention

Students, graduates, software engineers, career changers, remote-job seekers, startup candidates. Return reasons: new matches, saved roles, application deadlines, interview stages, follow-up reminders and resume tailoring.

### Screen-by-screen OpenUI journey

1. **Career Profile:** skills, seniority, preferred role, locations, remote preference, salary range. User clicks `Find roles`.
2. **Opportunity Feed:** generated job cards with company, role, source, location, remote status, date found and match explanation. User clicks `Compare` or `Save`.
3. **Role Comparison:** comparison table across selected jobs; required skills, seniority, salary if available, location, source freshness, unknown fields. User clicks `Why am I a fit?`.
4. **Fit & Gap Screen:** evidence-backed skill match, gaps, resume bullet suggestions. User clicks `Prepare application`.
5. **Application Workspace:** kanban (Saved → Preparing → Applied → Interview → Offer/Rejected), tasks, dates, notes and reminders. User updates status.
6. **Weekly Career Review:** funnel chart, follow-ups due, new matches and stale applications. User clicks next action.

### Monid calls

Use Discover first for job search; inspect exact schema and current price; then run. Candidate exact registry entries:
- `wellfound /search_jobs` — $0.03/call listed snapshot.
- `wellfound /get_trending_jobs` — $0.01/call.
- `litescrape /google/jobs` — $0.00015/call.
- `web3.career /search_jobs` — $0.01/call.

Do not hard-code schema from this report. Inspect each endpoint. Normalize results and deduplicate by canonical job URL/company/title/location. Preserve source URL and timestamp.

### Architecture

Next.js + React + TypeScript; OpenUI React renderer; server-side orchestration; Monid API; PostgreSQL for profiles/jobs/applications; Redis cache; background refresh queue; LLM for explanation and resume tailoring; deterministic rules for filters, duplicate matching and stage transitions.

Monid reads job data; app backend owns saved jobs and application actions. Keep Monid API key server-side. Add idempotency for user actions.

### Signature wow

- Live cross-provider job discovery.
- Compare 3 roles in one screen.
- “Why this role fits you” with source-backed evidence.
- Skill-gap matrix and tailored preparation checklist.
- One-click move into an application Kanban (not auto-submit).
- “What changed since yesterday?” delta feed.

### Risks and controls

- Duplicate/stale postings: canonical URL dedupe, posted/observed timestamps, stale marking.
- Salary/remote fields missing: render Unknown, never infer.
- Hallucinated eligibility: cite job text; distinguish source facts from model interpretation.
- Auto-apply risk: never submit without explicit user approval.
- Catalog changes: discover/inspect on setup or periodic refresh; contract tests.

### 60-second demo

0–5s: user chooses “Remote AI Engineer, Europe/Worldwide”. 5–15s: Monid Discover returns providers; show provider/endpoint. 15–25s: Inspect displays schema + price; Run retrieves roles. 25–35s: OpenUI renders live opportunity cards. 35–45s: user selects 3 roles; comparison table and fit/gap screen appear. 45–55s: user clicks Save; role enters Kanban with tasks. 55–60s: weekly review shows follow-up and next action.

### Honest score prediction

Usefulness 5/5; Interface fit 5/5; Polish target 4–5/5. It wins only if the data quality, source provenance and complete application workflow are real.

---

## Concept 2 — REPO COMMAND

**Pitch:** A repository operations cockpit that turns GitHub activity, dependencies and external developer signals into prioritized engineering actions.

### Evidence and Monid fit

Live registry query `q=github` returned:
- `api.kadec0.xyz /v1/github` ($0.02/call listed) — repo stats, user profiles, code search, stars/forks/language/topics/issues.
- `litescrape /github/search` ($0.00015/call listed).
- `litescrape /github/repository` (exact record visible; inspect price/schema).
- `litescrape /github/user` ($0.00015/call listed).

Litescrape provider description says it covers GitHub, npm, PyPI and Stack Overflow, but exact package endpoints need live discovery. Monid manifest also describes package registry/developer data categories.

### Users and retention

Open-source maintainers, software engineers, startup engineering teams, DevOps/security engineers. Return because issues, PRs, releases, dependency changes and risks evolve daily.

### Screens

1. **Repo Connect:** connect public repo / GitHub App; choose read-only scope.
2. **Command Center:** repo activity, open PRs/issues, release status, dependency freshness.
3. **Risk Graph:** dependencies, stale packages, suspicious changes and affected modules (only where source data supports it).
4. **Issue Triage:** duplicate clusters, priority and affected area; click issue.
5. **PR Review:** diff summary, tests, risk, related issue and reviewer checklist.
6. **Release Readiness:** blocking issues, changelog, release checklist and approval.

### Monid

Discover GitHub repository/user/search endpoints and package metadata endpoints; inspect schema and prices; run only selected calls. Use GitHub App/API directly for authenticated repo actions if Monid is read-only/data-first. Do not claim Monid can create PRs or modify GitHub unless a specific side-effect endpoint is inspected and approved.

### Architecture

Next.js, OpenUI, GitHub App, Monid, PostgreSQL, Redis, job queue, dependency graph, LLM issue clustering, deterministic severity and permission checks. Keep repository data snapshots and source timestamps.

### Wow

- “What changed since yesterday?”
- Repo X-ray dependency graph.
- Issue-to-PR traceability.
- Release readiness simulation.
- Maintainer memory with accepted conventions.

### Risks

GitHub rate limits, private repo permissions, false security claims, incomplete package coverage, stale release metadata. Start read-only; least privilege; never merge or publish without explicit human approval.

### 60-second demo

Connect repo → Monid discover/inspect/run GitHub metadata → show dependency and issue overview → select issue cluster → PR review card → release readiness screen.

### Honest score

Usefulness 5; Interface fit 5; Polish 4–5. Strongest technical fallback if the team is developer-focused.

---

## Concept 3 — CIVIC PULSE

**Pitch:** A local situation-awareness map that combines weather, public reports and authoritative advisories into source-labelled incident screens.

### Evidence and Monid fit

Live registry confirmed weather endpoints:
- `accuweather /get_weather` ($0.05/call listed).
- `weather-underground /get_forecast` ($0.02/call).
- `weather-underground /get_current_weather` ($0.01/call).

Maps query returned:
- `litescrape /bing/maps` ($0.00015/call).
- `apify /damilo/google-maps-scraper` ($0.003/result).
- `apify /johnvc/google-maps-directions-api` tiered.

These are weather/maps capabilities, **not verified official emergency alert, flood warning, road closure or shelter feeds**. Use official government/meteorological/disaster APIs directly where available; do not treat social posts or business listings as official confirmation.

### Users and retention

Residents, commuters, local communities, NGOs and journalists. Return for location updates, saved areas and incident changes.

### Screens

1. Area overview: location, weather, verified advisories, freshness.
2. Live map: source-labelled incidents and affected zones.
3. Incident detail: source timeline, confirmed/unconfirmed, contradictions.
4. What changed: new reports and official updates.
5. Response board: approved community tasks/requests (app-owned; carefully moderated).

### Architecture

OpenUI, Monid weather/maps/social search, official data integrations, PostgreSQL/PostGIS, Redis, event pipeline, source provenance engine, human verification workflow. Do not generate evacuation advice unless sourced from competent authority; clearly show official instructions.

### Wow

- Living local map.
- Evidence timeline and conflicting reports.
- “What changed near me?”
- Incident replay.

### Risks

False alerts, stale data, geolocation inaccuracies, emergency misinformation, privacy. Human verification, official source priority, no invented safety routes, no unsupported claims of shelter availability.

### 60-second demo

Select a test city → show Monid weather/maps call → render map → open source-labelled incident → show official-vs-unverified status → demonstrate change timeline. Use simulated incident data only if clearly labelled as simulation; never pass it off as live.

### Honest score

Usefulness 5; Interface fit 5; Polish 3–4 due to verification/safety complexity. Highest public-impact and wow potential, but highest data/safety risk.

---

## Cross-concept recommendation

| Goal | Best candidate | Reason |
|---|---|---|
| Application track | Opportunity OS (jobs-first) | Clear repeated user workflow; strongest balance |
| Best Use of Monid | Opportunity OS or Repo Command | Multiple exact live catalogue records; visible discovery/inspect/run |
| Hottest Build | Civic Pulse or Opportunity OS | Civic has visual public-impact hook; Opportunity OS has broad relatable value |
| Lowest data/safety risk | Repo Command | Public GitHub metadata; avoid auto-write actions |
| Best commercial SaaS | Opportunity OS / Repo Command | Recurring workflow and clear paid users |

**Final build recommendation:** Opportunity OS, jobs-first. Keep Repo Command as fallback if the team prefers a developer audience or can demonstrate deeper repo workflows faster. Do not select Civic Pulse unless authoritative local data sources are verified.
