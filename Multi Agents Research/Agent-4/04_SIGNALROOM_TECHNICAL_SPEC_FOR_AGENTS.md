# 4. SignalRoom — Technical Implementation Spec (For AI Coding Agents)

## Recommended Stack
- **Frontend:** Next.js (App Router) + React + Tailwind CSS + OpenUI (`npx @openuidev/cli@latest create`)
- **Backend:** Next.js Route Handlers (Node.js runtime)
- **LLM:** Gemini 2.5 Flash or Claude 3.7 Sonnet (fast OpenUI Lang streaming)
- **Data Layer:** Monid REST API (`https://monid.ai` — `/v1/discover`, `/v1/inspect`, `/v1/runs`, `/v1/wallet`, `/v1/controls`)
- **State / Persistence:** SQLite or Supabase (Saved Watchlists, cached flagship war-rooms, resilient `run_id` store)

## Mandatory Engineering Guardrails (Derived from L1 GitHub Issues)

### 1. Defensive `price.amount` Parser (`monid#109`)
```ts
export function parseMonidPriceUsd(price: any): number {
  if (!price) return 0;
  if (typeof price.amount === "number") return price.amount;
  if (typeof price.amount === "object" && price.amount !== null) {
    return Number(price.amount.usd ?? price.amount.value ?? price.amount.amount ?? 0);
  }
  return Number(price.amount ?? 0);
}
```

### 2. Hard USD Budget Cap & Resilient Async Run Polling (`monid#260`, `monid#26`)
- Always execute `POST /v1/discover` → `POST /v1/inspect` → sum estimated USD → enforce `maxUsdCap` (default `$0.25`) before calling `POST /v1/runs`.
- Immediately store `run_id` in DB/memory before polling `GET /v1/runs/{id}` with exponential backoff so transient poll errors never abandon the job.

### 3. Zero-Hallucination OpenUI Grounding (`openui#959`)
- System prompt mandate: *"NEVER invent numbers, dates, pricing, or quotes. Every MetricCard, TableRow, ChartPoint, and EvidenceCard MUST include `sourceRunId` and `sourceUrl` from the provided Monid tool outputs. If data is absent, explicitly render `Not verified in live run`."*

### 4. Security & Form State Hygiene (`openui#1827`, `openui#1898`)
- Sanitize all external links to allow only `https://` or `http://` (block `javascript:` / `data:`).
- Use per-browser session IDs rather than a shared global demo user ID.
- Maintain explicit client state for Blueprint toggles and Cost Slider before dispatching actions.

### 5. Two-Stage Progressive Streaming + Instant Demo Mode
- **Stage 1 (0–2s):** Fast endpoints (`litescrape /github/issues`, `Exa`) stream the initial OpenUI War-Room immediately.
- **Stage 2 (3–10s):** Heavier scrapers (`apify /apidojo/tweet-scraper`, `ScrapeCreators` Reddit) hydrate social sentiment cards asynchronously.
- **Instant Demo Mode:** Pre-cache `OpenAI vs Anthropic` and `Stripe vs Adyen` for <1s first impression, paired with a prominent **"Run Live via Monid"** toggle and live wallet balance ticker.
