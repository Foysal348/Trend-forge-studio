# Decision & Execution Plan — SignalDesk

## 1. Product decision

**Build SignalDesk** unless source-quality/incident corroboration cannot be demonstrated. Then narrow the demo to one region and one event category rather than switching to a generic dashboard.

One-line positioning:

> SignalDesk turns scattered public signals into a live, evidence-backed map and timeline of what changed in the places and topics you care about.

## 2. Demo scope (the smallest complete product)

Build one vertical slice end-to-end:

1. User selects one geographic area and one topic/event type.
2. Server runs a real Monid Discover → Inspect → Run cycle.
3. At least one actual provider result is normalized and rendered.
4. A second independent source is used where possible for corroboration.
5. OpenUI renders a map/list view, event detail, source cards and timeline.
6. User clicks an event, opens source evidence, then saves a watchlist.
7. A refresh action compares new evidence with the saved snapshot and shows “What Changed?”.

Do not build broad multi-city coverage before this slice works.

## 3. Screens and interaction acceptance criteria

### Home
- Shows selected region, latest checked time, active events and saved watchlists.
- Every event card has a clear click target and status label.
- Loading, empty, provider-failed and stale states are designed.

### Area map
- Pins link to real normalized event IDs.
- Selecting a pin updates the detail panel.
- Filters change the displayed data, not just decoration.

### Event detail
- Shows summary, evidence sources, source time, retrieval time and confidence rationale.
- “Reported” and “confirmed” are distinct.
- Clicking source opens original URL.

### What Changed
- Compares prior and current normalized evidence snapshots.
- New, changed, removed and unresolved facts are separate.
- It never claims a change if timestamps or entity matching are ambiguous.

### Watchlist
- Save/remove is persistent in backend.
- Refresh runs the server workflow and logs Monid call IDs.
- User can set refresh cadence and pause monitoring.

## 4. Backend services

- `monid-gateway`: server-only REST wrapper.
- `intent-planner`: converts selected region/topic into constrained discovery queries.
- `endpoint-registry`: stores inspected endpoint metadata with inspection timestamp and TTL.
- `job-runner`: handles synchronous and async provider execution.
- `evidence-normalizer`: maps provider output to common event/evidence schema.
- `event-correlator`: deduplicates and links event reports.
- `snapshot-diff`: computes “What Changed?”.
- `openui-response`: constructs constrained OpenUI Lang output.
- `watchlist-service`: persists user settings and snapshots.

## 5. Suggested normalized data model

```ts
type Evidence = {
  id: string;
  provider: string;
  endpoint: string;
  sourceUrl?: string;
  sourcePublishedAt?: string;
  retrievedAt: string;
  providerRunId: string;
  providerHttpStatus?: number;
  claimText: string;
  entityKeys: string[];
  geo?: { lat?: number; lon?: number; label?: string };
  evidenceClass: "official" | "news" | "social" | "other";
};

type EventRecord = {
  id: string;
  title: string;
  summary: string;
  status: "confirmed" | "reported" | "conflicting" | "unknown";
  firstSeenAt: string;
  lastSeenAt: string;
  evidenceIds: string[];
  geo?: { lat?: number; lon?: number; label?: string };
  confidenceRationale: string[];
};
```

Treat this as a proposed application schema; provider payloads vary and must be mapped explicitly.

## 6. OpenUI design rules

- Generate screens from a bounded component library, not arbitrary code/HTML.
- Use cards for event summaries, map/list for spatial discovery, timeline for sequence, table for source comparison, and forms for filters/watchlist preferences.
- Keep a stable `eventId` across screen updates.
- Store authoritative data in backend state; do not rely on generated UI text as the database.
- When a form submits, validate and persist it; replay should restore the saved state.
- Show skeleton/loading/empty/error states.
- Every button must have a real action.
- Use user-visible labels: “Reported”, “Official source”, “Conflicting”, “Last checked”.

## 7. Agent roles

| Role | Owns | Evidence/deliverable |
|---|---|---|
| Product/UX agent | Flows, UI library, design system | Clickable screens and UX tests |
| Monid engineer | Discover/Inspect/Run, polling, costs | Real request/response logs, schemas, price record |
| Data/intelligence engineer | Normalization, event correlation, provenance | Test fixtures, source mapping, false-positive tests |
| Full-stack integrator | DB, API, state, deployment | End-to-end vertical slice |
| Demo/submission owner | Video, repo, social post, entry | 60-second demo and accepted submission |

## 8. Test plan

- Monid auth failure (401).
- Insufficient balance (402).
- Discovery returns no endpoints.
- Inspect returns changed schema.
- Run sync success.
- Run async 202 + poll success.
- Run completes but provider returns 404/429/500.
- Duplicate reports from multiple providers.
- Conflicting sources.
- Old source with fresh retrieval timestamp.
- Missing publication timestamp.
- Wrong/ambiguous geography.
- User saves watchlist and reloads.
- Refresh shows accurate diff.
- Browser never receives Monid API key.

## 9. Demo script (60 seconds)

| Seconds | Visual | Narration |
|---|---|---|
| 0–5 | SignalDesk title + area selector | “What changed around this area?” |
| 5–12 | User selects region/topic; map UI appears | “SignalDesk turns the question into an intelligence screen.” |
| 12–22 | Monid Discover, Inspect, Run panel with provider/endpoint/price | “Monid discovers the right data tool, inspects its schema and price, then executes it.” |
| 22–32 | Real event cards and map pins | “These events come from actual external provider results.” |
| 32–42 | Click event; source evidence and timeline | “Every claim has a source, timestamp and status.” |
| 42–52 | Click What Changed; compare snapshots | “We show what changed, not just another summary.” |
| 52–60 | Save watchlist; show next monitoring state | “Your intelligence workspace is ready for the next update.” |

## 10. Submission checklist

- [ ] Project name and one-line description.
- [ ] Application track selected.
- [ ] Best Use of Monid selected.
- [ ] Repo/package link works and includes setup instructions.
- [ ] About-one-minute demo video uploaded.
- [ ] Public X or LinkedIn post tags `@openuidev` / OpenUI and links to the build.
- [ ] Submit form saved and post verified by the submission flow.
- [ ] Hottest Build/leaderboard option enabled if available.
- [ ] Demo visibly proves real Monid Discover/Inspect/Run usage.
- [ ] No fabricated results, votes or provider activity.
- [ ] Reconfirm deadline and timezone on official page.

## 11. Biggest product risk

False confidence. SignalDesk must not convert unverified posts into “confirmed incidents.” The interface should make uncertainty legible and reward evidence quality over the volume of alerts.
