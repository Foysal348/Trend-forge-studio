# Monid Live Test: Dec 18, 2026 (first authenticated calls)

Keyword: **"portable blender"** · Wallet before: **$1.00** · Total spent: **≈ $0.0062**

| Source | Provider / endpoint | Result | Items | Cost | Time |
|---|---|---|---|---|---|
| TikTok Shop | `scrapecreators /tiktok-shop/search` (`queryParams: {query, region:"US"}`) | ✅ COMPLETED, provider 200 | 17 products: title, image, video, price_info, rate_info, **sold_info**, seller | $0.00188 | ~8s |
| 1688 wholesale | `mrscraper /1688/category` (`body: {query, currency:"USD"}`) | ✅ | 60 offers: price in USD + yuan, **MOQ**, sales ("26K+ sold"), supplier, image | $0.001 | ~7s |
| Amazon | `dataforseo /amazon/products` (`body: {keyword, location_name:"United States", language_name:"English (United States)"}`) | ✅ (1st try 400: language required) | 115 items: price, rating, **bought_past_month**, ASIN, best seller / Amazon's Choice | $0.0033 | **~57s** ⚠️ |
| Reddit | `sft /free/reddit/search` (`body: {query, postedWithin:"this-year", limit}`) | ✅ | 5 real buyer discussions (e.g. "do they actually work or just for Instagram?") | **$0 (free tier, 200/day)** | ~4s |

## Verdict
**TrendForge's core data works.** Every arbitrage signal exists:
- Retail price + demand (Amazon `bought_past_month`, TikTok `sold_info`)
- Wholesale cost + MOQ (1688: $4.40–$11.92 vs Amazon/TikTok retail)
- Real buyer pain (Reddit)

## Facts learned (not found by any research agent)
1. **Inspect returns the schema in `input.queryParams` / `input.body`, not `inputSchema`** as the docs say. Read `input`.
2. `price.amount` is `{value, currency}` (confirms monid#109).
3. Each endpoint wants different wrappers (`queryParams` vs `body`). Build these from inspect at runtime.
4. Inspect gives **latency metrics** (`runTimeMs.p50/p95`) and **health** (`stable`/`healthy`/`degraded`) → show them on the pre-flight card.
5. Discover returns a relevance `score`, `tags` (`no-markup`, `free`) and `hints`.
6. Error status calls are not billed. A 400 validation error cost $0.
7. Amazon (DataForSEO) is slow (p50 17s, our run ~57s). Stream it last or cache it.
8. All 4 runs returned synchronously (200). The async 202 path has not been seen yet.
9. **Wallet = $1.** Media (HeyGen/MiniMax/ElevenLabs) needs a top-up.
