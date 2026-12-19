# Monid

> "The tool layer for AI agents": 4,500+ tools from 113+ providers behind one API key, pay-per-call.

- Site: https://monid.ai · Docs: https://monid.ai/docs · https://monid.ai/llms.txt · OpenAPI: https://monid.ai/openapi.json
- API keys: https://app.monid.ai/access/api-keys
- Credits: the hackathon page says $10 for new accounts (through Jan 10, 2027; expires after 30 days). Monid's homepage says $1. Check at signup.

## Award: Best Use of Monid ($1,500)
Any track. Select it on the entry and **show Monid use in the demo video**.

## Access
| Way | How |
|---|---|
| REST | `POST https://api.monid.ai/v1/run`, `Authorization: Bearer $MONID_API_KEY` |
| CLI | `npm i -g @monid-ai/cli` → `monid discover` / `monid inspect` (free) / `monid run` (billed) |
| MCP | `claude mcp add --transport http monid https://mcp.monid.ai/v1` |

## Verified API (docs.monid.ai/api, checked Dec 18, 2026)
| Method | Path | Purpose |
|---|---|---|
| POST | `/v1/discover` | Search for endpoints in natural language |
| POST | `/v1/inspect` | Schema, price and docs of one endpoint |
| POST | `/v1/run` | Execute. Sync → 200; async (e.g. Apify) → **202 + runId** |
| GET | `/v1/runs/:runId` | Poll status and get the result |

⚠️ A completed run has two separate indicators: `status` and `providerResponse.httpStatus`. `COMPLETED` with a provider 4xx/5xx is a failure.
⚠️ Monid is read-only: "focused on reading and fetching data, not app actions". For writes, use Composio or Zapier.

## Example call
```ts
await fetch("https://api.monid.ai/v1/run", {
  method: "POST",
  headers: { Authorization: "Bearer " + process.env.MONID_API_KEY, "Content-Type": "application/json" },
  body: JSON.stringify({
    provider: "scrapecreators",
    endpoint: "/reddit/search",
    input: { queryParams: { query: "..." } },
    maxCost: 0.002,
  }),
});
```
Response `status: "COMPLETED"`. Errors: 429 (rate limit), 402 / `MAX_COST_EXCEEDED` (credit or budget).

## Reference: "The Reddit Times" cookbook
https://github.com/thesysdev/burn-the-chat-cookbook/tree/main/monid/reddit-times
Monid fetches Reddit data → an LLM writes OpenUI Lang → OpenUI renders a newspaper page. Next.js, Node ≥ 22.13.
