# 2. Competitive Landscape (Dec 18, 2026) & Verified Monid Endpoints

## Observed Entries & Crowded Spaces
1. **Bounty Desk** (YouTube demo published Dec 18, 2026 — `https://www.youtube.com/watch?v=CeKNBjfTaYg`):
   - Targeting Application + Best Use of Monid.
   - Implements `discover → inspect → single bounded run, no retries, hard USD cap` on `litescrape /github/issues` (`$0.00015` live run).
   - **Strategic Takeaway:** Transparent `discover → inspect → run` with hard USD caps and live cost proof resonates strongly with judges. However, Bounty Desk is narrowly scoped to GitHub issues.
2. **Official Burn The Chat Cookbook** (`https://github.com/thesysdev/burn-the-chat-cookbook`):
   - Features a Monid recipe: *"turn Reddit discussions into interactive newspapers with ScrapeCreators through Monid."*
   - **Strategic Takeaway:** Do not build a simple Reddit newspaper clone; differentiate with multi-provider synthesis and interactive drill-downs.
3. **Other Visible Entries:**
   - Renderers/Plugins: `OpenUI Textual` (Python terminal), `PaperButterfly` (iOS/Android), `OpenUI Live Replies`.
   - Generic Chat-to-UI / Site Builders: `Nixsites`, `Ember: burn the chat`, `RedlineBench`.
   - Clichés to Avoid: Basic stock-chart chatbot, weather widget, generic travel itinerary generator ("chat with components added").

## High-Value White Space
- **Zero-Chat Interactive Decision Workspaces:** Zero chatbox. Users pick an intent, confirm a live Monid cost/source blueprint, and every subsequent click (chart spike, table row, filter, slider) triggers fresh Monid data and morphs the entire OpenUI screen.
- **Pay-Per-Call Transparency:** Surfacing `discover → inspect → run` + live wallet delta directly in the UI makes Monid indispensable and obvious to judges.
- **Daily Retention Loops:** Watchlists, delta alerts ("What changed in the last 24h?"), Kanban pipelines, and developer agent-ops dashboards.

## Verified Monid Endpoints & Capabilities
- **Core REST / CLI API:**
  - `POST /v1/discover` (`monid discover -q "..."`) — Natural language discovery returning endpoint health, latency, score, and pricing.
  - `POST /v1/inspect` (`monid inspect`) — Full input schema, output shape, and pricing details.
  - `POST /v1/runs` & `GET /v1/runs/{id}` (`monid run`, `monid runs list/get/stop`) — Execute and poll runs.
  - `GET /v1/wallet` (`monid balance`), `GET /v1/controls`, `GET /v1/rankings`.
- **Verified Providers & Endpoints:**
  - **Apify:** `/apidojo/tweet-scraper` (`$0.003/call`), `/apidojo/twitter-user-scraper` (`$0.003/call`) — *Verified in `monid.ai/docs/cli/discover`*.
  - **LiteScrape:** `/github/issues` (`~$0.00015/call`) — *Verified in Bounty Desk live demo (Dec 18, 2026)*.
  - **ScrapeCreators:** Reddit discussions scraping — *Verified in `thesysdev/burn-the-chat-cookbook`*.
  - **Exa:** Web & news search — *Verified in `monid-ai/monid` GitHub*.
  - **Agent Messaging:** Agent email, SMS, outbound calls (`saperly /place-calls` noted in `monid#83`, subject to country restrictions).
- **Best Practice:** Resolve additional provider endpoints dynamically via `POST /v1/discover` at runtime instead of hardcoding unverified paths.
