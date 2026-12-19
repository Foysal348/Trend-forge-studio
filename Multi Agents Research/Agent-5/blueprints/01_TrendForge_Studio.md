# আইডিয়া ১: TrendForge Studio

## 1. Name + One-Line Pitch
**TrendForge Studio** — যেকোনো প্রোডাক্ট নিশ বা ভাইরাল ভিডিও লিংক দিন, আর OpenUI + Monid কয়েক সেন্টের মধ্যে তা রূপান্তর করবে লাইভ TikTok Shop/Amazon/1688/Reddit আর্বিট্রেজ ওয়ার রুমে এবং এক ক্লিকেই তৈরি করবে লঞ্চ-রেডি AI অ্যাড ক্রিয়েটিভ ও টকিং-অ্যাভাটার UGC ভিডিও।

## 2. Problem Solved (Evidence-Linked)
- **P10 (L1 Direct + L2 + L3 High confidence):** ই-কমার্স ও D2C উদ্যোক্তাদের প্রোডাক্ট রিসার্চ ও অ্যাড বানাতে আলাদা আলাদা স্ক্র্যাপিং (যেমন Apify Starter $19/মাস), সোশ্যাল অ্যানালিটিক্স এবং মিডিয়া ভেন্ডর সাবস্ক্রিপশন ম্যানেজ করতে হয়, অথচ Monid-এ এগুলো একই প্রিপেইড ব্যালেন্সে পে-পার-কল মডেলে পাওয়া যায়।
- **P12 (L3 High confidence):** ভাইরাল হাইপ বনাম বাস্তব ক্রেতাদের অভিযোগ ও হোলসেল মার্জিন এক স্ক্রিনে ট্রায়াঙ্গুলেট করার কোনো অ্যাপ নেই।
- **P2 (L1 Direct):** OpenUI-এর `#1866` মাল্টিমোডাল `extractToolResult` ড্রপ বাগকে সার্ভার-সাইড মিডিয়া-নরমালাইজার দিয়ে পাশ কাটিয়ে লাইভ ইমেজ/অডিও/ভিডিও রেন্ডার করা হয়।
- **P3 (L1 Direct):** `#959` ডেটা হ্যালুসিনেশন বন্ধ করে প্রতিটি দাম, রেটিং ও মার্জিন সরাসরি লাইভ Monid `Query()` ও ডিটারমিনিস্টিক সূত্রে বাইন্ড করা হয়।
- **P6 & P7 (L1 Direct):** জিরো-LLM-ক্লিক মার্জিন সিমুলেটর এবং লাইভ পেনি-লেভেল Monid কস্ট-গার্ড নিশ্চিত করে কোনো অপ্রত্যাশিত বিল আসবে না।

## 3. Target Users + Why They Keep Coming Back
ই-কমার্স ও ড্রপশিপিং ফাউন্ডার, D2C ব্র্যান্ড ম্যানেজার, TikTok Shop অ্যাফিলিয়েট ক্রিয়েটর এবং পারফরম্যান্স মার্কেটিং এজেন্সি। ভাইরাল প্রোডাক্ট ট্রেন্ড প্রতি ২৪–৭২ ঘণ্টায় বদলে যায়; বিক্রেতারা প্রতিদিন নতুন নিশ স্ক্যান করতে, কম্পিটিটরদের দাম ও রিভিউ মনিটর করতে, মার্জিন সিমুলেট করতে এবং নতুন অ্যাড হুক/ক্রিয়েটিভ জেনারেট করতে ফিরে আসবেন।

## 4. Full User Journey (Screen by Screen)
1. **স্ক্রিন ১ (Opportunity Radar):** ইউজার একটি নিশ টাইপ করেন (যেমন `"portable espresso maker"`) বা TikTok/Instagram রিল লিংক পেস্ট করেন এবং কাস্টম OpenUI **Run Cap Slider** (`$0.10`–`$1.00`) সেট করেন। OpenUI স্ট্রিম করে **Pre-Flight Cost & Route Card**। ইউজার ক্লিক করেন **"Launch Live Scan"**।
2. **স্ক্রিন ২ (Cross-Signal Arbitrage Matrix):** ৪টি ইন্টারঅ্যাক্টিভ প্যানেল: (ক) Viral Velocity Cards (TikTok Shop সেলস/রেটিং/হ্যাশট্যাগ চার্ট), (খ) Price & Wholesale Spread Table (TikTok Shop vs Amazon vs 1688), (গ) Pain-Point Sentiment Matrix (Amazon + Reddit অভিযোগ), (ঘ) লাইভ **Monid Penny-Meter**। ইউজার ক্লিক করেন **"Simulate Profit & Attack Angle"**।
3. **স্ক্রিন ৩ (Zero-LLM Margin & Unit-Economics Simulator):** ইন্টারঅ্যাক্টিভ Sliders (`$unitCost`, `$shipping`, `$retailPrice`, `$adCPA`, `$returnRate`) যা OpenUI `$variables`-এ **কোনো LLM কল ছাড়াই** তাৎক্ষণিক Net Margin %, Break-Even ROAS এবং 30-Day Cashflow BarChart আপডেট করে। ইউজার Positioning Angle Chips টিক করে ক্লিক করেন **"Forge Launch Creatives"**।
4. **স্ক্রিন ৪ (One-Click Multimodal Ad Studio):** (ক) Hero Product Image Gallery (MiniMax), (খ) Interactive Audio Hook Player (ElevenLabs), (গ) 5-Second UGC Talking-Avatar Video Preview (HeyGen), এবং (ঘ) Launch Checklist & Copy Cards (`@CopyToClipboard` ও `Export Creative Pack`)।

## 5. Monid Tools to Use
- **Monid Core API:** `POST /v1/discover/endpoints`, `POST /v1/inspect`, `GET /v1/runs/{runId}`, Start Run, Wallet Balance & Run Caps (Discover/Inspect ফ্রি; Start/Wallet/Controls-এর এক্সাক্ট REST পাথ `not verified`)
- **AnyAPI** (`/tiktok_shop.search`) ও **MrScraper** (`/tiktok/search` $0.0100/call, `/tiktok/product` $0.0120/call, `0 Markup`)
- **TikHub** (`/api/v1/tiktok/shop/web/fetch_product_id_by_share_link` $0.0010/call) ও **Litescrape** (`/tiktok/search-hashtag` $0.00015/call, `0 Markup`)
- **AnyAPI** (`/reddit.subreddit_search`) ও **Apify** (`/crawlerbros/reddit-comment-scraper`)
- **Amazon** (DataForSEO / AnyAPI / Apify, $0.00015/call থেকে) ও **1688** (50% off; এক্সাক্ট পাথ `not verified — runtime-discovered`)
- **MiniMax** (`image_generation` / `image-01`), **ElevenLabs** (audio) ও **HeyGen** (video/avatar; এক্সাক্ট REST পাথ `not verified — runtime-discovered`)

## 6. Architecture
ডুয়াল-মডেল আর্কিটেকচার: ফাস্ট রাউটার মডেল (`google/gemini-3.6-flash-free`) ইনটেন্ট পার্সিং ও Monid `discover`/`inspect` সিলেকশনের জন্য, এবং হাই-অ্যাকিউরেসি UI মডেল OpenUI Gateway-এর মাধ্যমে স্ট্রিমিং `OpenUI Lang` জেনারেশনের জন্য। Next.js App Router ব্যাকএন্ডে স্কোপড Monid API key (`runs:*`, `wallet:read`)। প্যারালাল অ্যাসিঙ্ক ফ্যান-আউট ইঞ্জিন (`Promise.allSettled` + অটো-ফেইলওভার: `Litescrape → TikHub → AnyAPI → MrScraper`)। মিডিয়া জবগুলো অ্যাসিঙ্ক পোলিং শেষে সার্ভার-সাইড **Multimodal Media Adapter** (P2 ফিক্স) দিয়ে টাইপড JSON URL হিসেবে OpenUI কাস্টম কম্পোনেন্টে ঢুকবে। Convex/Supabase-এ Watchlist ও Monid Run Receipt History।

## 7. Signature "Wow" Features
1. **Live Monid Penny-Meter & Receipt Drawer** (`0 Markup` ব্যাজ ও এক্সাক্ট কল-খরচ)।
2. **Auto-Failover Visual Flash** (`Failover → Backup Provider`, `$0 billed for provider error`)।
3. **Data-to-Video One-Click Bridge** (Amazon/Reddit নেগেটিভ রিভিউ সরাসরি HeyGen অ্যাড হুকে ঢুকে স্ক্রিনেই প্লে হয়)।

## 8. Expected Score (1–5 Each)
- **Usefulness:** 5/5
- **Interface Fit:** 5/5
- **UX Polish:** 5/5

## 9. Key Technical Risks + Mitigation
1. **HeyGen/MiniMax ভিডিও ল্যাটেন্সি (১৫–৪৫ সেকেন্ড):** প্রোগ্রেসিভ স্ট্রিমিংয়ে ইমেজ ও অডিও আগে দেখানো, ভিডিও ব্যাকগ্রাউন্ড `Query` পোলিংয়ে পপ-ইন।
2. **OpenUI `#1869` (Slider defaultValue) ও `#1866` (media drop) বাগ:** কাস্টম `defineComponent` (`MarginSlider`, `MediaPreviewCard`)।
3. **স্ক্র্যাপার রেট-লিমিট/খালি ডেটা:** ২–৩টি প্রোভাইডারের অটো-ফেইলওভার চেইন ও ১-ক্লিক রিট্রাই/ডিসপিউট।

## 10. 60-Second Demo Video Script
1. **0:00–0:08:** Hook + `"portable espresso maker"` + Run Cap `$0.50`।
2. **0:08–0:18:** OpenUI Pre-Flight Route Card-এ লাইভ `Monid Discover → Inspect` রেট ও **"Launch Scan"**।
3. **0:18–0:32:** ৪-প্যানেল লাইভ ট্রায়াঙ্গুলেশন (TikTok Shop, Amazon, 1688, Reddit) + লাইভ Monid Penny-Meter।
4. **0:32–0:44:** Zero-LLM Margin Simulator-এ স্লাইডার টেনে তাৎক্ষণিক চার্ট আপডেট (`0 LLM tokens`)।
5. **0:44–0:55:** **"Forge Ad Creative"** → MiniMax ইমেজ, ElevenLabs অডিও ও HeyGen ৫-সেকেন্ডের UGC অ্যাড প্লে।
6. **0:55–1:00:** ফাইনাল Monid Receipt মডাল: *"7 providers · 1 API key · 1 prepaid balance · Built with OpenUI + Monid."*

## 11. Why It Beats Other Entries
একই ফ্লো-তে Monid-এর মাল্টি-সোর্স ই-কমার্স/সোশ্যাল ডেটা + জেনারেটিভ মিডিয়া এবং OpenUI-এর জিরো-LLM-ক্লিক ক্যালকুলেটর একত্রিত করে একটি তাত্ক্ষণিকভাবে অর্থ-উপার্জনকারী ও ভাইরাল-যোগ্য কনজিউমার প্রোডাক্ট তৈরি করে।
