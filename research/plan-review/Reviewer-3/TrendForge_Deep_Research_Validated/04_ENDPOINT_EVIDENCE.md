# 04 — Monid endpoint evidence register
Research date: 18 December 2026.

Evidence grade: L1 = first-party page opened/surfaced; L2 = trusted secondary; L3 = inference. A public page is not an API registry record or successful live run.

| Task | Endpoint | Price evidence | Latency evidence | Health | Status |
|---|---|---|---|---|---|
| Amazon product | provider `litescrape`, `/amazon/product` | $0.00015/call in first-party guide (verified 2026-11-30) | One example reports `total_time_taken` 1.870803947s; NOT p50/p95 | One example provider HTTP 200 | Public example evidenced, not original user receipt |
| Reddit search | `/free/reddit/search` | Landing page advertises $0.00; historical price shown $0.0003 | Not published | Not published | Candidate; inspect current registry |
| Reddit subreddit posts | `/free/reddit/subreddit-posts` | $0.00 promo | Not published | Not published | Candidate |
| Reddit comments | `/free/reddit/comments` | $0.00 promo; old shown $0.00054 | Not published | Not published | Candidate |
| TikTok search | `/free/tiktok/search` | $0.00 promo; old shown $0.0003 | Not published | Not published | Candidate |
| TikTok videos | `/free/tiktok/videos` | $0.00 promo; old shown $0.00015 | Not published | Not published | Candidate |
| TikTok comments | `/free/tiktok/comments` | $0.00 promo; old shown $0.00047 | Not published | Not published | Candidate |
| TikTok transcript | `/free/tiktok/transcript` | $0.00 promo; old shown $0.00015 | Not published | Not published | Candidate |
| 1688 supplier | Exact endpoint not verified | Not verified | Not verified | Not verified | Do not claim integrated |
| MiniMax | Exact Monid endpoint not verified | Not verified | Not verified | Not verified | Planned only |
| ElevenLabs | Exact Monid endpoint not verified | Not verified | Not verified | Not verified | Planned only |
| HeyGen | Exact Monid endpoint not verified | Not verified | Not verified | Not verified | Planned only |

Sources:
- Amazon guide: https://monid.ai/blog/guides/how-to-use-the-amazon-product-api-in-your-agent
- Free social: https://monid.ai/lp/free-social-api
- 1688 category page: https://monid.ai/tools/1688

The public registry URL pattern specified in the original brief (`https://api.monid.ai/public/v1/endpoints?q=...`) could not be retrieved with the available web reader. Thus exact registry health/p50/p95 are NOT VERIFIED.

## Endpoint validation receipt required
For each endpoint save: validated_at_utc, provider, path, task, schema hash, redacted input, discovered price and model, health, p50_ms, p95_ms, runId, requestId, lifecycle status, provider HTTP status, billed amount, result count, sample hash and fallback.

## Safe example commands
```bash
# discover (free)
curl -sS https://api.monid.ai/v1/discover  -H "Authorization: Bearer $MONID_API_KEY"  -H "Content-Type: application/json"  -d '{"query":"Amazon product details by ASIN","limit":10}'

# inspect (free) — use exact values returned by discover
curl -sS https://api.monid.ai/v1/inspect  -H "Authorization: Bearer $MONID_API_KEY"  -H "Content-Type: application/json"  -d '{"provider":"litescrape","endpoint":"/amazon/product"}'

# run (paid) — only after schema review and user-approved spend
curl -sS https://api.monid.ai/v1/run  -H "Authorization: Bearer $MONID_API_KEY"  -H "Content-Type: application/json"  -d '{"provider":"litescrape","endpoint":"/amazon/product","input":{"queryParams":{"asin":"REPLACE_WITH_VALID_ASIN","amazon_domain":"amazon.com"}}}'
```
Illustrative only; actual `inspect` schema is authoritative. Never run paid calls without explicit budget approval.
