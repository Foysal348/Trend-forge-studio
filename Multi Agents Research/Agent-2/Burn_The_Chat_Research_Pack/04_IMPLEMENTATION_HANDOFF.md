# 04 — Implementation Handoff for Engineering Agents

## 1. Product decision

Primary: **Opportunity OS — Job & Career Opportunity Command Center**. Scope for buildathon: job discovery → compare → fit/gap → save → application Kanban → follow-up. Grants/tenders excluded from the core promise unless separately verified.

## 2. Non-negotiable product rules

1. OpenUI must generate real task-specific interfaces; not static cards pretending to be generated.
2. Monid calls must be real, visible and attributable: provider, endpoint, listed price, run ID, status, provider HTTP status.
3. Monid API key stays server-side.
4. Discover → Inspect → Run; never call an uninspected unknown endpoint.
5. Store source URL, provider, retrieval timestamp and raw/normalized provenance.
6. Do not fabricate salary, location, remote status, application deadline or company details. Unknown is a valid UI state.
7. Never auto-apply or send messages without explicit user confirmation.
8. Persist application state in app database, not only chat history or generated UI.

## 3. Suggested monorepo

```text
apps/web/                  # Next.js frontend + OpenUI renderer
apps/api/                  # API routes / server orchestration
packages/openui-library/   # approved components and signatures
packages/monid-client/     # typed Monid API client
packages/domain/           # normalized job and application schemas
packages/agents/           # discovery, ranking, explanation agents
packages/ui-contracts/     # Zod schemas for generated screens
infra/                     # database, Redis, worker config
```

## 4. Monid client pseudocode

```ts
const MONID_BASE = "https://api.monid.ai";

async function monidRequest(path: string, body?: unknown) {
  const response = await fetch(`${MONID_BASE}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${process.env.MONID_API_KEY}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(`Monid ${response.status}: ${JSON.stringify(payload)}`);
  return { httpStatus: response.status, payload };
}

async function discoverJobs(query: string) {
  return monidRequest("/v1/discover", { query, limit: 10 });
}

async function inspectEndpoint(provider: string, endpoint: string) {
  return monidRequest("/v1/inspect", { provider, endpoint });
}

async function runEndpoint(provider: string, endpoint: string, input: object) {
  const { httpStatus, payload } = await monidRequest("/v1/run", { provider, endpoint, input });
  if (httpStatus === 200) return validateProviderResult(payload);
  if (httpStatus === 202) return pollRun(payload.runId);
  throw new Error(`Unexpected Monid response: ${httpStatus}`);
}

async function pollRun(runId: string) {
  // Use bounded exponential backoff + max elapsed time.
  // Check lifecycle status AND providerResponse.httpStatus.
  // COMPLETED + provider HTTP 404/429/500 is not successful data retrieval.
}
```

This is implementation guidance, not a tested SDK. Adapt to exact response contracts from current docs and Inspect.

## 5. Tool selection policy

- Discover at runtime for user query; maintain a small allowlist for known, verified job providers after first inspection.
- Compare endpoint price, schema completeness, source freshness, coverage and prior success.
- Prefer two distinct sources for important roles when cost permits.
- Do not call all providers blindly; cap calls per user search.
- Cache query results and deduplicate.
- Save `provider`, `endpoint`, `runId`, `price`, `billing`, `providerResponse.httpStatus`, `createdAt`, `completedAt`.

## 6. Suggested domain model

```ts
type Job = {
  id: string;
  canonicalUrl: string;
  title: string;
  company: string | null;
  location: string | null;
  remoteType: "remote" | "hybrid" | "onsite" | "unknown";
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  description: string | null;
  sourceProvider: string;
  sourceEndpoint: string;
  sourceUrl: string | null;
  observedAt: string;
  postedAt: string | null;
  freshness: "fresh" | "aging" | "stale" | "unknown";
};

type Application = {
  id: string;
  userId: string;
  jobId: string;
  stage: "saved" | "preparing" | "applied" | "interview" | "offer" | "rejected" | "withdrawn";
  nextAction: string | null;
  dueAt: string | null;
  notes: string | null;
  updatedAt: string;
};
```

## 7. OpenUI component library ideas

Define a bounded component library, not an unrestricted UI generator:
- `OpportunityCard(job, matchReason, freshness, sourceLabel, actions)`
- `OpportunityComparisonTable(jobs, dimensions)`
- `SkillMatchMatrix(requirements, userEvidence)`
- `ApplicationKanban(columns, items)`
- `FollowUpTimeline(events)`
- `SourceEvidencePanel(sources)`
- `MonidRunReceipt(provider, endpoint, price, runId, status)`

Buttons should trigger typed backend actions (`save_job`, `compare_jobs`, `move_application_stage`, `set_follow_up`). The model may propose an action; server validates permissions and state transition.

## 8. UI state and persistence

- Use stable IDs for jobs and applications.
- Store generated screen payload/version with the turn if audit is needed.
- Keep domain state outside ephemeral UI output.
- On refresh/replan, hydrate from DB and reconcile with current source data.
- Ignore stale async writes if the user changes profile/search context.
- Use optimistic updates only with rollback on server failure.

## 9. QA gates

- [ ] Discover returns endpoints for at least two job queries.
- [ ] Inspect schema validation passes for each selected endpoint.
- [ ] Run sync and async path tests (or mock async only in tests, never claim live).
- [ ] Completed run with provider HTTP 404 is handled as no match, not success.
- [ ] 429 and 5xx errors have bounded retry/backoff.
- [ ] Costs are visible and budgeted.
- [ ] Duplicate jobs collapse into one canonical role.
- [ ] Unknown salary/location/remote fields remain Unknown.
- [ ] Application Kanban persists after reload.
- [ ] OpenUI generated screens use real data and real click handlers.
- [ ] Keyboard, mobile and empty/error/loading states polished.
- [ ] Demo shows live Monid calls and no fake usage.

## 10. Demo choreography (60 sec)

0–5: Start on clean career profile.  
5–12: Choose role/location and click Find.  
12–22: Show Monid Discover result, inspect exact endpoint schema/price, then run.  
22–32: OpenUI streams opportunity cards from real results.  
32–42: Select three roles; generated comparison table shows source-backed differences.  
42–50: Open fit/gap matrix and click Save.  
50–57: Application enters Kanban; add follow-up task.  
57–60: Show Monid usage receipt + tagline: “Find the right role. Make the next move.”

## 11. Submission checklist

Official rules say: save build name, one-line description, track, repo/package link and ~1-minute demo video; post publicly on X or LinkedIn tagging `@openuidev` / OpenUI; post must be live and verified. Select Best Use of Monid and visibly demonstrate it. Do not buy/fake votes.

Deadline: 20 Dec 2026 11:59 PM PT. Confirm final event clock on official site.
