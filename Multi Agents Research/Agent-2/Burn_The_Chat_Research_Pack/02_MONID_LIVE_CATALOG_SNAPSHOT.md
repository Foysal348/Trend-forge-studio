# 02 — Monid Live Public Endpoint Registry Snapshot

**Observed:** 18 December 2026  
**Registry URL pattern:** `https://api.monid.ai/public/v1/endpoints?q={query}&limit=20`  
**Purpose:** Ground product choices in exact registry records instead of guessing endpoint names.

## Important interpretation

These are live registry records returned by the public endpoint catalogue at the time of inspection. They are **not proof that the endpoint was executed successfully**, nor that its current price/schema remains unchanged. Before implementing each call, use authenticated `POST /v1/inspect` with provider and endpoint. Then execute a low-cost test with explicit budget caps.

## A. GitHub query

Registry query: `q=github&limit=20`.

| Provider | Endpoint | Display name | Listed price | Description / notes |
|---|---|---|---:|---|
| `api.kadec0.xyz` | `/v1/github` | Github | $0.02/call | GitHub data: repository stats, user profiles, code-search results, stars, forks, language, topics, issues. |
| `litescrape` | `/github/user` | Get GitHub User | $0.00015/call | Public GitHub user/org profile. |
| `litescrape` | `/github/search` | Search GitHub Repositories | $0.00015/call | Search public repositories by keywords and qualifiers. |
| `litescrape` | `/github/repository` | Get GitHub Repository | Registry returned record; inspect schema before use. |

Litescrape provider description says it also covers GitHub, npm, PyPI and Stack Overflow, but do not infer exact npm/PyPI endpoint paths from provider description alone.

## B. Jobs query

Registry query: `q=jobs&limit=20`.

| Provider | Endpoint | Display name | Listed price | Description |
|---|---|---|---:|---|
| `wellfound` | `/get_trending_jobs` | List trending jobs | $0.01/call | Startup jobs, company profiles and trending roles. |
| `litescrape` | `/google/jobs` | Search Google Jobs | $0.00015/call | Search Google Jobs listings by query and location. |
| `web3.career` | `/search_jobs` | Search jobs | $0.01/call | Web3 job listings, salary/remote filters and company intelligence. |
| `wellfound` | `/search_jobs` | Search startup jobs | $0.03/call | Search startup roles and company profiles. |

This is the strongest direct support for a jobs-first Opportunity OS. Actual input fields and output shape must be obtained from Inspect.

## C. Grants and tenders query

Registry query: `q=grants&limit=20` returned five records, but the visible results were irrelevant matches (e.g. SEC insider stock options, Nextdoor directory, Flickr, Instagram). This is a search-ranking false positive, not verified grant coverage.

Registry query: `q=tenders&limit=20` returned:

```json
{"items":[],"total":0}
```

Conclusion: **Do not claim Monid currently has verified grant/tender endpoints based on this snapshot.** Use official government/funder portals directly or verify fresh catalog coverage before adding this feature.

## D. Weather query

Registry query: `q=weather&limit=20`.

| Provider | Endpoint | Display name | Listed price | Description |
|---|---|---|---:|---|
| `accuweather` | `/get_weather` | Get current weather and forecast | $0.05/call | Current conditions, multi-day forecast and health alerts worldwide. |
| `weather-underground` | `/search` | Search locations | $0.01/call | Search weather station locations. |
| `weather-underground` | `/get_forecast` | Get forecast | $0.02/call | Forecast and historical weather data. |
| `weather-underground` | `/search_nearby_stations` | Find nearby stations | $0.01/call | Nearby station lookup. |
| `weather-underground` | `/get_current_weather` | Get current conditions | $0.01/call | Current observations. |

This supports weather context in Civic Pulse, but weather is not an emergency alert or official hazard feed.

## E. Maps query

Registry query: `q=maps&limit=20`.

| Provider | Endpoint | Display name | Listed price | Description |
|---|---|---|---:|---|
| `litescrape` | `/bing/maps` | Search Bing Maps | $0.00015/call | Search map listings around a map center or look up an entity. |
| `apify` | `/damilo/google-maps-scraper` | Search Google Maps | $0.003/result | Local business listings by keyword and location. |
| `apify` | `/johnvc/google-maps-directions-api` | Get Google Maps Directions | tiered; shown default $0.014554/result | Directions between origin and destination; tiered billing details must be inspected. |
| `mapsdataai` | `/categories` | Search Business Categories | $0.00/call | Business categories. |
| `mapsdataai` | `/jobs` | Scrape Google Maps Leads | $0.0019/result | Businesses with emails in supported geographies (US, Canada, UK, Australia per provider description). |

Civic Pulse must not interpret Google/Bing map listings as verified safe shelters or emergency facilities. A source's business listing is not an official safety certification.

## F. Reddit query

Registry query: `q=reddit&limit=20`.

| Provider | Endpoint | Display name | Listed price | Description |
|---|---|---|---:|---|
| `apify` | `/crawlerbros/reddit-comment-scraper` | List Reddit Comments | $0.001/result + $0.05 flat fee | Comment threads with scores/authors/nesting. |
| `sft` | `/free/reddit/user` | Reddit User | Free | Public Reddit user profile. Free tier limits in offer metadata. |
| `apify` | `/practicaltools/apify-reddit-api` | Reddit API | $0.002/result | Structured Reddit data via OAuth2. |
| `sft` | `/free/reddit/post` | Reddit Post | Free | Public Reddit post. Free tier limits in offer metadata. |
| `litescrape` | `/reddit/post` | Get Reddit Post | $0.00015/call | Public post and available discussion comments. |

This confirms Reddit Times is not merely an abstract category; the cookbook already uses a specific Monid-backed Reddit workflow. Avoid duplicating it.

## G. Monid API contract — exact documented routes

Base URL: `https://api.monid.ai`  
Auth: `Authorization: Bearer <MONID_API_KEY>`  
Header: `Content-Type: application/json`.

### Discover

```http
POST https://api.monid.ai/v1/discover
Authorization: Bearer <MONID_API_KEY>
Content-Type: application/json

{"query":"startup jobs by role and location","limit":5}
```

Returns matching provider slug, endpoint path, description and price.

### Inspect

```http
POST https://api.monid.ai/v1/inspect
Authorization: Bearer <MONID_API_KEY>
Content-Type: application/json

{"provider":"wellfound","endpoint":"/search_jobs"}
```

Returns input schema, pricing, provider docs, notes and usage example.

### Run

```http
POST https://api.monid.ai/v1/run
Authorization: Bearer <MONID_API_KEY>
Content-Type: application/json

{"provider":"wellfound","endpoint":"/search_jobs","input":{}}
```

**Do not use an empty input in production.** Fill it only from the inspected schema. Synchronous calls can return 200; async calls can return 202 and a run ID.

### Poll async run

```http
GET https://api.monid.ai/v1/runs/<runId>
Authorization: Bearer <MONID_API_KEY>
```

Validate both lifecycle status and `providerResponse.httpStatus`.

### Wallet balance

```http
GET https://api.monid.ai/v1/wallet/balance
Authorization: Bearer <MONID_API_KEY>
```

## H. Cost governance

- Inspect price immediately before execution.
- Enforce per-request `maxCost` if supported by the endpoint/client integration; confirm exact semantics in current Monid skill/docs before relying on it.
- Cache successful read results with a TTL appropriate to the data type.
- Do not repeatedly poll aggressively; use backoff.
- Track listed price, actual billing, provider status and run ID.
- Do not assume displayed price equals final total when `PER_RESULT`, tiered, selector-based or flat-fee pricing is involved.

## I. What remains unverified

- No authenticated `/v1/inspect` or `/v1/run` was executed in this research because no user Monid key was supplied.
- Exact input schemas for the listed providers remain to be inspected.
- Provider terms, geographic restrictions, data freshness and rate limits need confirmation.
- Current prices may change; registry output is a dated snapshot.
- Grants/tenders coverage was not established.
