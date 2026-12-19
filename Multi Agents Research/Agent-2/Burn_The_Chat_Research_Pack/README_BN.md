# Burn The Chat — Deep Research & AI Handoff Pack

**Research snapshot:** 18 December 2026  
**Target:** Burn The Chat / OpenUI Application track + Best Use of Monid + Hottest Build  
**Language:** Bengali (technical terms, APIs, product names and code in English)

## এই ZIP-এ কী আছে

1. `01_EXECUTIVE_RESEARCH_BN.md` — নতুন discovery, corrected conclusions, problem evidence, competitive landscape, scoring ও final recommendation.
2. `02_MONID_LIVE_CATALOG_SNAPSHOT.md` — Monid-এর live public endpoint registry থেকে দেখা exact provider/path/price snapshot; schema ও price পুনরায় Inspect করতে হবে.
3. `03_THREE_APPLICATION_CONCEPTS_BN.md` — Civic Pulse, Repo Command, Opportunity OS-এর screen-by-screen journey, architecture, Monid plan, risks, demo.
4. `04_IMPLEMENTATION_HANDOFF.md` — architecture, data model, API orchestration, security, quality gates, demo and submission checklist.
5. `05_SOURCE_LEDGER.md` — URL, date, evidence level, short quote এবং কী দাবি সমর্থন করে.
6. `06_INDEPENDENT_AI_REVIEW_PROMPT.md` — অন্য AI-কে ZIP দিয়ে independent critique, live verification এবং final build recommendation করানোর prompt.
7. `research_metadata.json` — snapshot metadata এবং verification limitations.

## সবচেয়ে গুরুত্বপূর্ণ নতুন সিদ্ধান্ত

আগের analysis-এর তুলনায় সবচেয়ে বড় update: Monid-এর public endpoint registry-তে কিছু **exact live records** পাওয়া গেছে। ফলে আগের মতো provider category-কে endpoint-availability হিসেবে অনুমান করা হয়নি।

- GitHub: `api.kadec0.xyz /v1/github`; Litescrape `/github/search`, `/github/repository`, `/github/user`.
- Jobs: Wellfound `/get_trending_jobs`, `/search_jobs`; Litescrape `/google/jobs`; Web3 Career `/search_jobs`.
- Weather: AccuWeather `/get_weather`; Weather Underground `/get_forecast`, `/get_current_weather`.
- Maps: Litescrape `/bing/maps`; Apify `/damilo/google-maps-scraper`; Apify directions actor.
- Tenders: registry query `tenders` returned `items: []` in this snapshot. `grants` query returned false positives, not a verified grant endpoint.

**Important:** এগুলো Monid public registry snapshot, execution test নয়। Exact input schema, billing conditions, geographic coverage, terms and live availability `POST /v1/inspect` দিয়ে যাচাই করতে হবে। API key না থাকায় paid/live provider execution করা হয়নি।

## Recommended reading order for another AI

Read `01` → `02` → `03` → `04` → `05`, then follow `06` exactly. Treat all tool catalogue data as dated evidence, not permanent guarantees.
