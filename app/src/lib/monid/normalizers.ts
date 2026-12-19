import { createHash } from "crypto";
import type {
  EvidenceItem,
  FreshnessState,
  NormalizedListing,
  PainTheme,
  RedditDiscussion,
  SourcePlatform,
} from "@/types/trendforge";
import { sanitizeHttpUrl } from "../safe-url.mjs";

export interface NormalizerContext {
  region: string;
  capturedAt: string;
  freshness: FreshnessState;
  runId: string;
}

function toRecord(val: unknown): Record<string, unknown> {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  return {};
}

function toStringOrUndefined(val: unknown): string | undefined {
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (typeof val === "number" && Number.isFinite(val)) {
    return String(val);
  }
  return undefined;
}

function parseNullableNumber(val: unknown): number | null {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return null;
    // Handle ranges like "$4.40 - $11.92" -> take the first number, preserving any leading sign
    const rangeMatch = trimmed.match(/(-?\d[\d,]*(?:\.\d+)?)/);
    if (!rangeMatch) return null;
    const cleaned = rangeMatch[1].replace(/,/g, "");
    const num = Number.parseFloat(cleaned);
    return Number.isFinite(num) ? num : null;
  }
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    return (
      parseNullableNumber(obj.value) ??
      parseNullableNumber(obj.amount) ??
      parseNullableNumber(obj.current) ??
      parseNullableNumber(obj.usd) ??
      parseNullableNumber(obj.price) ??
      parseNullableNumber(obj.min)
    );
  }
  return null;
}

function parsePositivePrice(val: unknown): number | null {
  const num = parseNullableNumber(val);
  if (num === null || num <= 0) {
    return null;
  }
  return Number(num.toFixed(2));
}

export function parseCompactCount(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : null;
  }
  if (typeof raw !== "string") {
    return null;
  }
  const match = raw.match(/(-?\d[\d,]*(?:\.\d+)?)\s*([kKmMbB])?/);
  if (!match) return null;
  const base = Number.parseFloat(match[1].replace(/,/g, ""));
  if (!Number.isFinite(base) || base < 0) return null;
  const suffix = (match[2] ?? "").toUpperCase();
  if (suffix === "K") return Math.round(base * 1_000);
  if (suffix === "M") return Math.round(base * 1_000_000);
  if (suffix === "B") return Math.round(base * 1_000_000_000);
  return Math.round(base);
}

export function extractPackCount(text?: string | null): number {
  if (!text) return 1;
  const patterns = [
    /(?<![.\d])(\d{1,2})\s*[- ]?\s*pack\b/i,
    /\bpack\s+of\s+(\d{1,2})\b(?![.\d])/i,
    /\bset\s+of\s+(\d{1,2})\b(?![.\d])/i,
    /(?<![.\d])(\d{1,2})\s*pcs\b/i,
    /(?<![.\d])(\d{1,2})\s*pieces?\b/i,
    /(?<![.\d])(\d{1,2})\s*count\b/i,
    /(?<![.\d])(\d{1,2})\s*ct\b/i,
    /(?<![.\d])(\d{1,2})\s*pairs?\b/i,
    /(?<![.\d])(\d{1,2})x\s+(?!magnif|zoom|fast|strong|long|more|less|speed|power|optical|digital|bright|thick|big|large|high|better|quick|durab|life|battery|capacity|watt|volt|blade|layer|mode|gear|level)[a-z]/i,
  ];
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match) {
      const count = Number.parseInt(match[1], 10);
      if (Number.isFinite(count) && count >= 1 && count <= 50) {
        return count;
      }
    }
  }
  return 1;
}

export function computeUnitPriceUsd(
  priceUsd: number | null,
  packCount: number
): number | null {
  if (priceUsd === null || !Number.isFinite(priceUsd) || priceUsd <= 0) {
    return null;
  }
  const safePack = packCount >= 1 ? packCount : 1;
  return Number((priceUsd / safePack).toFixed(2));
}

function stableId(prefix: string, seed: string): string {
  const hash = createHash("sha1").update(seed).digest("hex").slice(0, 10);
  return `${prefix}_${hash}`;
}

function extractFirstUrl(candidates: unknown[], depth = 0): string | undefined {
  if (depth > 4) return undefined;
  for (const c of candidates) {
    if (typeof c === "string") {
      const clean = sanitizeHttpUrl(c);
      if (clean) return clean;
    } else if (Array.isArray(c) && c.length > 0) {
      const first = c[0];
      if (typeof first === "string") {
        const clean = sanitizeHttpUrl(first);
        if (clean) return clean;
      } else if (first && typeof first === "object") {
        const rec = toRecord(first);
        const nested = extractFirstUrl(
          [rec.url, rec.src, rec.url_list, rec.image_url],
          depth + 1
        );
        if (nested) return nested;
      }
    } else if (c && typeof c === "object") {
      const rec = toRecord(c);
      const nested = extractFirstUrl(
        [
          rec.url,
          rec.src,
          rec.url_list,
          rec.thumb_url_list,
          rec.play_addr,
          rec.download_addr,
        ],
        depth + 1
      );
      if (nested) return nested;
    }
  }
  return undefined;
}

function extractArrayFromPayload(
  raw: unknown,
  candidateKeys: string[]
): unknown[] {
  if (Array.isArray(raw)) return raw;
  const rec = toRecord(raw);
  for (const key of candidateKeys) {
    const val = rec[key];
    if (Array.isArray(val)) return val;
  }
  for (const wrapperKey of ["data", "body", "result"] as const) {
    const wrapped = rec[wrapperKey];
    if (wrapped && typeof wrapped === "object") {
      if (Array.isArray(wrapped)) return wrapped;
      const wrappedRec = toRecord(wrapped);
      for (const key of candidateKeys) {
        const val = wrappedRec[key];
        if (Array.isArray(val)) return val;
      }
      if (Array.isArray(wrappedRec.data)) return wrappedRec.data;
    }
  }
  return [];
}

/**
 * Normalize TikTok Shop (`scrapecreators /tiktok-shop/search`)
 * Deduplicates by product ID and marks soldWindowNote as lifetime snapshot.
 */
export function normalizeTikTokShopPayload(
  raw: unknown,
  ctx: NormalizerContext
): NormalizedListing[] {
  const items = extractArrayFromPayload(raw, [
    "products",
    "items",
    "results",
    "product_list",
    "search_results",
  ]);

  const seenIds = new Set<string>();
  const listings: NormalizedListing[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = toRecord(items[i]);
    const product = toRecord(item.product_info ?? item.product ?? item);

    const rawId =
      toStringOrUndefined(product.product_id) ??
      toStringOrUndefined(product.id) ??
      toStringOrUndefined(item.product_id) ??
      toStringOrUndefined(item.id);

    const title =
      toStringOrUndefined(product.title) ??
      toStringOrUndefined(product.name) ??
      toStringOrUndefined(product.product_name) ??
      toStringOrUndefined(item.title);

    if (!title) continue;

    const dedupeKey = rawId ?? title.toLowerCase();
    if (seenIds.has(dedupeKey)) continue;
    seenIds.add(dedupeKey);

    const priceInfo = toRecord(
      product.price_info ?? item.price_info ?? product.price
    );
    const priceUsd =
      parsePositivePrice(priceInfo.sale_price) ??
      parsePositivePrice(priceInfo.real_price) ??
      parsePositivePrice(priceInfo.price) ??
      parsePositivePrice(priceInfo.min_price) ??
      parsePositivePrice(priceInfo.format_price) ??
      parsePositivePrice(product.price) ??
      parsePositivePrice(item.price);

    const originalPrice =
      parsePositivePrice(priceInfo.original_price) ??
      parsePositivePrice(priceInfo.origin_price) ??
      parsePositivePrice(priceInfo.market_price);

    const soldInfo = toRecord(product.sold_info ?? item.sold_info);
    const soldCountLabel =
      toStringOrUndefined(soldInfo.sold_count_str) ??
      toStringOrUndefined(soldInfo.sold_text) ??
      toStringOrUndefined(soldInfo.sold_count) ??
      toStringOrUndefined(product.sold_count) ??
      toStringOrUndefined(item.sold);
    const soldCountNumeric =
      parseCompactCount(soldInfo.sold_count) ??
      parseCompactCount(soldCountLabel) ??
      parseCompactCount(product.sold_count);

    const rateInfo = toRecord(product.rate_info ?? item.rate_info);
    const rating =
      parseNullableNumber(rateInfo.score) ??
      parseNullableNumber(rateInfo.rating) ??
      parseNullableNumber(product.rating);
    const reviewCount =
      parseCompactCount(rateInfo.review_count) ??
      parseCompactCount(rateInfo.count) ??
      parseCompactCount(product.review_count);

    const sellerObj = toRecord(product.seller ?? item.seller ?? product.shop);
    const sellerName =
      toStringOrUndefined(sellerObj.name) ??
      toStringOrUndefined(sellerObj.shop_name) ??
      toStringOrUndefined(sellerObj.seller_name) ??
      toStringOrUndefined(product.seller_name);

    const imageUrl = extractFirstUrl([
      product.image,
      product.images,
      product.cover,
      product.img,
      product.image_url,
      item.image,
      item.images,
    ]);

    const videoUrl = extractFirstUrl([
      product.video,
      product.video_url,
      item.video,
      item.video_url,
    ]);

    const rawUrl =
      toStringOrUndefined(product.url) ??
      toStringOrUndefined(product.product_url) ??
      toStringOrUndefined(product.seo_url) ??
      toStringOrUndefined(item.url) ??
      (rawId
        ? `https://shop.tiktok.com/view/product/${encodeURIComponent(rawId)}`
        : undefined);
    const url = sanitizeHttpUrl(rawUrl);

    const packCount = extractPackCount(title);
    const unitPriceUsd = computeUnitPriceUsd(priceUsd, packCount);

    listings.push({
      id: rawId ? `tt_${rawId}` : stableId("tt", `${title}_${i}`),
      platform: "tiktok_shop",
      title,
      url,
      imageUrl,
      videoUrl,
      priceUsd,
      originalPrice,
      originalCurrency:
        toStringOrUndefined(priceInfo.currency) ??
        toStringOrUndefined(priceInfo.currency_name) ??
        "USD",
      unitPriceUsd,
      packCount,
      brand: toStringOrUndefined(product.brand),
      rating: rating !== null && rating >= 0 && rating <= 5 ? rating : null,
      reviewCount,
      soldCountLabel,
      soldCountNumeric,
      soldWindowNote: "Lifetime snapshot (no time window)",
      sellerName,
      region: ctx.region,
      capturedAt: ctx.capturedAt,
      freshness: ctx.freshness,
      runId: ctx.runId,
    });
  }

  return listings;
}

/**
 * Normalize Amazon (`dataforseo /amazon/products`)
 * Never defaults missing prices to 0.
 */
export function normalizeAmazonPayload(
  raw: unknown,
  ctx: NormalizerContext
): NormalizedListing[] {
  const rawRec = toRecord(raw);
  const rec = Array.isArray(rawRec.tasks)
    ? rawRec
    : Array.isArray(toRecord(rawRec.data).tasks)
      ? toRecord(rawRec.data)
      : rawRec;
  let items: unknown[] = [];
  // Monid can retain the DataForSEO result groups in output[].items.
  if (Array.isArray(raw)) items = raw.flatMap(group => Array.isArray(toRecord(group).items) ? toRecord(group).items as unknown[] : []);

  // DataForSEO standard nested structure: tasks[0].result[0].items
  if (Array.isArray(rec.tasks) && rec.tasks.length > 0) {
    const firstTask = toRecord(rec.tasks[0]);
    if (Array.isArray(firstTask.result) && firstTask.result.length > 0) {
      const firstResult = toRecord(firstTask.result[0]);
      if (Array.isArray(firstResult.items)) {
        items = firstResult.items;
      }
    }
  }
  if (items.length === 0 && Array.isArray(rec.result) && rec.result.length > 0) {
    const firstResult = toRecord(rec.result[0]);
    if (Array.isArray(firstResult.items)) {
      items = firstResult.items;
    }
  }
  if (items.length === 0) {
    items = extractArrayFromPayload(raw, [
      "items",
      "products",
      "results",
      "organic_results",
    ]);
  }

  const seen = new Set<string>();
  const listings: NormalizedListing[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = toRecord(items[i]);
    const itemType = toStringOrUndefined(item.type);
    // Skip pure editorial/carousel containers without title/asin
    if (itemType && itemType.includes("editorial") && !item.asin) continue;

    const title =
      toStringOrUndefined(item.title) ?? toStringOrUndefined(item.name);
    if (!title) continue;

    const asin =
      toStringOrUndefined(item.asin) ?? toStringOrUndefined(item.data_asin);
    const dedupeKey = asin ?? title.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const priceUsd =
      parsePositivePrice(item.price_from) ??
      parsePositivePrice(item.price) ??
      parsePositivePrice(item.price_to);

    const originalPrice =
      parsePositivePrice(item.price_to) ??
      parsePositivePrice(item.previous_price);

    const ratingObj = toRecord(item.rating);
    const rating =
      parseNullableNumber(ratingObj.value) ?? parseNullableNumber(item.rating);
    const reviewCount =
      parseCompactCount(ratingObj.votes_count) ??
      parseCompactCount(item.reviews_count) ??
      parseCompactCount(item.review_count);

    const boughtRaw =
      item.bought_past_month ?? item.bought_in_past_month ?? item.sales_volume;
    const soldCountNumeric = parseCompactCount(boughtRaw);
    const soldCountLabel =
      typeof boughtRaw === "number"
        ? `${boughtRaw.toLocaleString()}+ bought in past month`
        : toStringOrUndefined(boughtRaw);

    const rawUrl =
      toStringOrUndefined(item.url) ??
      (asin ? `https://www.amazon.com/dp/${encodeURIComponent(asin)}` : undefined);
    const url = sanitizeHttpUrl(rawUrl);

    const imageUrl = extractFirstUrl([
      item.image_url,
      item.image,
      item.thumbnail,
      item.images,
    ]);

    const packCount = extractPackCount(title);
    const unitPriceUsd = computeUnitPriceUsd(priceUsd, packCount);

    listings.push({
      id: asin ? `amz_${asin}` : stableId("amz", `${title}_${i}`),
      platform: "amazon",
      title,
      url,
      imageUrl,
      priceUsd,
      originalPrice:
        originalPrice !== null && originalPrice !== priceUsd
          ? originalPrice
          : null,
      originalCurrency: toStringOrUndefined(item.currency) ?? "USD",
      unitPriceUsd,
      packCount,
      brand: toStringOrUndefined(item.brand),
      asin,
      rating: rating !== null && rating >= 0 && rating <= 5 ? rating : null,
      reviewCount,
      soldCountLabel,
      soldCountNumeric,
      soldWindowNote: "Bought in past month",
      sellerName: toStringOrUndefined(item.seller_name),
      region: ctx.region,
      capturedAt: ctx.capturedAt,
      freshness: ctx.freshness,
      runId: ctx.runId,
    });
  }

  return listings;
}

/**
 * Normalize 1688 Wholesale (`mrscraper /1688/category`)
 */
export function normalize1688Payload(
  raw: unknown,
  ctx: NormalizerContext
): NormalizedListing[] {
  const items = extractArrayFromPayload(raw, [
    "offers",
    "products",
    "items",
    "results",
    "list",
  ]);

  const seen = new Set<string>();
  const listings: NormalizedListing[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = toRecord(items[i]);
    const title =
      toStringOrUndefined(item.title) ??
      toStringOrUndefined(item.subject) ??
      toStringOrUndefined(item.name);
    if (!title) continue;

    const rawId =
      toStringOrUndefined(item.offerId) ??
      toStringOrUndefined(item.offer_id) ??
      toStringOrUndefined(item.id) ??
      toStringOrUndefined(item.productId);

    const dedupeKey = rawId ?? title.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const priceObj = toRecord(item.price);
    const priceUsd =
      parsePositivePrice(item.price_usd) ??
      parsePositivePrice(item.priceUsd) ??
      parsePositivePrice(priceObj.usd) ??
      parsePositivePrice(item.minPrice) ??
      parsePositivePrice(item.price) ??
      parsePositivePrice(item.priceRange);

    const originalPrice =
      parsePositivePrice(item.price_cny) ??
      parsePositivePrice(item.priceCny) ??
      parsePositivePrice(priceObj.cny) ??
      parsePositivePrice(item.yuanPrice);

    const moqRaw =
      item.moq ??
      item.minOrderQuantity ??
      item.min_order ??
      item.minQuantity ??
      item.startQuantity;
    const moq = parseCompactCount(moqRaw);

    const soldRaw =
      item.sales ??
      item.sold ??
      item.soldCount ??
      item.saleCount ??
      item.gmv ??
      item.bookedCount;
    const soldCountLabel = toStringOrUndefined(soldRaw);
    const soldCountNumeric = parseCompactCount(soldRaw);

    const supplierObj = toRecord(item.supplier ?? item.company ?? item.shop);
    const sellerName =
      toStringOrUndefined(item.supplierName) ??
      toStringOrUndefined(item.companyName) ??
      toStringOrUndefined(supplierObj.name) ??
      toStringOrUndefined(supplierObj.companyName) ??
      toStringOrUndefined(item.supplier);

    const imageUrl = extractFirstUrl([
      item.image,
      item.imageUrl,
      item.image_url,
      item.imgUrl,
      item.images,
    ]);

    const rawUrl =
      toStringOrUndefined(item.url) ??
      toStringOrUndefined(item.detailUrl) ??
      toStringOrUndefined(item.productUrl) ??
      (rawId
        ? `https://detail.1688.com/offer/${encodeURIComponent(rawId)}.html`
        : undefined);
    const url = sanitizeHttpUrl(rawUrl);

    const packCount = extractPackCount(title);
    const unitPriceUsd = computeUnitPriceUsd(priceUsd, packCount);

    listings.push({
      id: rawId ? `1688_${rawId}` : stableId("1688", `${title}_${i}`),
      platform: "1688",
      title,
      url,
      imageUrl,
      priceUsd,
      originalPrice,
      originalCurrency: originalPrice !== null ? "CNY" : "USD",
      unitPriceUsd,
      packCount,
      moq: moq !== null && moq > 0 ? moq : null,
      soldCountLabel,
      soldCountNumeric,
      soldWindowNote: "Supplier historical sales (1688)",
      sellerName,
      region: ctx.region,
      capturedAt: ctx.capturedAt,
      freshness: ctx.freshness,
      runId: ctx.runId,
    });
  }

  return listings;
}

const NEGATIVE_KEYWORDS = [
  "broke",
  "broken",
  "leak",
  "leaks",
  "leaking",
  "weak",
  "junk",
  "trash",
  "waste",
  "terrible",
  "horrible",
  "died",
  "dead",
  "stopped working",
  "doesn't work",
  "doesnt work",
  "not worth",
  "overpriced",
  "cheaply",
  "flimsy",
  "loud",
  "noisy",
  "hard to clean",
  "battery",
  "charge",
  "charging",
  "return",
  "refund",
  "scam",
  "gimmick",
  "regret",
  "disappointed",
  "issue",
  "problem",
  "complaint",
];

const POSITIVE_KEYWORDS = [
  "love",
  "great",
  "awesome",
  "amazing",
  "worth it",
  "recommend",
  "solid",
  "works well",
  "works great",
  "reliable",
  "best",
  "happy",
  "surprisingly good",
  "game changer",
];

interface ThemeRule {
  id: string;
  theme: string;
  keywords: string[];
}

const PAIN_THEME_RULES: ThemeRule[] = [
  {
    id: "battery_charging",
    theme: "Battery life & charging reliability",
    keywords: ["battery", "charge", "charging", "usb", "dies", "dead", "power bank"],
  },
  {
    id: "durability_leaks",
    theme: "Durability, leaks & build quality",
    keywords: [
      "leak",
      "leaks",
      "leaking",
      "broke",
      "broken",
      "crack",
      "flimsy",
      "cheap",
      "seal",
      "stopped working",
    ],
  },
  {
    id: "performance_power",
    theme: "Weak performance / underpowered motor",
    keywords: [
      "weak",
      "power",
      "ice",
      "jam",
      "stuck",
      "doesn't work",
      "doesnt work",
      "gimmick",
      "instagram",
      "actually work",
    ],
  },
  {
    id: "cleaning_maintenance",
    theme: "Hard to clean & hygiene concerns",
    keywords: ["clean", "wash", "dishwasher", "mold", "smell", "rust", "rinse"],
  },
  {
    id: "size_portability",
    theme: "Size, capacity & portability trade-offs",
    keywords: ["small", "tiny", "heavy", "bulky", "capacity", "fit", "size"],
  },
  {
    id: "noise_usability",
    theme: "Noise & awkward daily usability",
    keywords: ["loud", "noisy", "annoying", "button", "lid", "awkward"],
  },
  {
    id: "value_quality_control",
    theme: "Price vs. quality / inconsistent QC",
    keywords: [
      "overpriced",
      "worth",
      "return",
      "refund",
      "quality",
      "knockoff",
      "fake",
      "scam",
    ],
  },
];

function classifySentiment(text: string): "positive" | "negative" | "mixed" {
  const lower = text.toLowerCase();
  let neg = 0;
  let pos = 0;
  for (const kw of NEGATIVE_KEYWORDS) {
    if (lower.includes(kw)) neg += 1;
  }
  for (const kw of POSITIVE_KEYWORDS) {
    if (lower.includes(kw)) pos += 1;
  }
  if (neg > 0 && pos > 0) return "mixed";
  if (neg > 0) return "negative";
  if (pos > 0) return "positive";
  return "mixed";
}

function extractPainPointSummary(title: string, snippet: string): string | undefined {
  const combined = `${title} ${snippet}`.toLowerCase();
  for (const rule of PAIN_THEME_RULES) {
    if (rule.keywords.some((kw) => combined.includes(kw))) {
      return rule.theme;
    }
  }
  return undefined;
}

/**
 * Normalize Reddit (`sft /free/reddit/search`) and extract PainTheme[].
 */
export function normalizeRedditPayload(
  raw: unknown,
  ctx: NormalizerContext
): { discussions: RedditDiscussion[]; painThemes: PainTheme[] } {
  const items = extractArrayFromPayload(raw, [
    "posts",
    "results",
    "items",
    "discussions",
    "children",
  ]);

  const seen = new Set<string>();
  const discussions: RedditDiscussion[] = [];

  for (let i = 0; i < items.length; i++) {
    const outer = toRecord(items[i]);
    const item = outer.data && typeof outer.data === "object"
      ? toRecord(outer.data)
      : outer;

    const title =
      toStringOrUndefined(item.title) ?? toStringOrUndefined(item.headline);
    if (!title) continue;

    const rawId =
      toStringOrUndefined(item.id) ??
      toStringOrUndefined(item.post_id) ??
      stableId("rd", `${title}_${i}`);
    if (seen.has(rawId)) continue;
    seen.add(rawId);

    const permalink = toStringOrUndefined(item.permalink);
    const rawUrl =
      toStringOrUndefined(item.url) ??
      toStringOrUndefined(item.link) ??
      (permalink
        ? permalink.startsWith("http")
          ? permalink
          : `https://www.reddit.com${permalink.startsWith("/") ? "" : "/"}${permalink}`
        : undefined);
    const url =
      sanitizeHttpUrl(rawUrl) ??
      `https://www.reddit.com/search/?q=${encodeURIComponent(title)}`;

    const subredditRaw =
      toStringOrUndefined(item.subreddit) ??
      toStringOrUndefined(item.subreddit_name_prefixed) ??
      "reddit";
    const subreddit = subredditRaw.replace(/^r\//i, "");

    const snippetRaw =
      toStringOrUndefined(item.snippet) ??
      toStringOrUndefined(item.selftext) ??
      toStringOrUndefined(item.body) ??
      toStringOrUndefined(item.text) ??
      title;
    const snippet =
      snippetRaw.length > 260 ? `${snippetRaw.slice(0, 257)}...` : snippetRaw;

    const score =
      parseCompactCount(item.score ?? item.ups ?? item.upvotes) ?? 0;
    const commentCount =
      parseCompactCount(
        item.num_comments ?? item.commentCount ?? item.comments_count
      ) ?? 0;

    let createdAt: string | undefined;
    if (typeof item.created_utc === "number" && Number.isFinite(item.created_utc)) {
      createdAt = new Date(item.created_utc * 1000).toISOString();
    } else if (typeof item.createdAt === "string") {
      createdAt = item.createdAt;
    } else if (typeof item.created === "string") {
      createdAt = item.created;
    }

    const sentiment = classifySentiment(`${title} ${snippet}`);
    const painPoint = extractPainPointSummary(title, snippet);

    discussions.push({
      id: `rd_${rawId}`,
      title,
      subreddit,
      url,
      score,
      commentCount,
      snippet,
      sentiment,
      painPoint,
      createdAt,
      capturedAt: ctx.capturedAt,
      runId: ctx.runId,
    });
  }

  // Cluster pain themes
  const themeBuckets = new Map<
    string,
    { theme: string; quotes: string[]; sourceUrls: Set<string>; count: number }
  >();

  for (const disc of discussions) {
    const combined = `${disc.title} ${disc.snippet}`.toLowerCase();
    for (const rule of PAIN_THEME_RULES) {
      if (rule.keywords.some((kw) => combined.includes(kw))) {
        const existing = themeBuckets.get(rule.id) ?? {
          theme: rule.theme,
          quotes: [],
          sourceUrls: new Set<string>(),
          count: 0,
        };
        existing.count += 1;
        if (existing.quotes.length < 3) {
          existing.quotes.push(disc.title);
        }
        const safeUrl = sanitizeHttpUrl(disc.url);
        if (safeUrl) {
          existing.sourceUrls.add(safeUrl);
        }
        themeBuckets.set(rule.id, existing);
      }
    }
  }

  const painThemes: PainTheme[] = Array.from(themeBuckets.entries())
    .map(([id, bucket]) => {
      const severity: PainTheme["severity"] =
        bucket.count >= 3 ? "high" : bucket.count === 2 ? "medium" : "low";
      return {
        id,
        theme: bucket.theme,
        frequency: bucket.count,
        severity,
        quotes: bucket.quotes,
        sourceUrls: Array.from(bucket.sourceUrls),
      };
    })
    .sort((a, b) => b.frequency - a.frequency);

  return { discussions, painThemes };
}

export function buildEvidenceItems(params: {
  listings: NormalizedListing[];
  redditDiscussions: RedditDiscussion[];
  providerMap: Record<SourcePlatform, { provider: string; endpoint: string }>;
  region: string;
  redditFreshness?: FreshnessState;
}): EvidenceItem[] {
  const evidence: EvidenceItem[] = [];

  for (const listing of params.listings) {
    const safeUrl = sanitizeHttpUrl(listing.url);
    if (!safeUrl) continue;
    const meta = params.providerMap[listing.platform];
    evidence.push({
      id: `ev_${listing.id}`,
      source: listing.platform,
      provider: meta.provider,
      endpoint: meta.endpoint,
      url: safeUrl,
      title: listing.title,
      snippet: [
        listing.priceUsd !== null ? `$${listing.priceUsd.toFixed(2)}` : "Price N/A",
        listing.soldCountLabel ? listing.soldCountLabel : null,
        listing.moq ? `MOQ ${listing.moq}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      region: listing.region || params.region,
      capturedAt: listing.capturedAt,
      runId: listing.runId,
      freshness: listing.freshness,
    });
  }

  for (const disc of params.redditDiscussions) {
    const safeUrl = sanitizeHttpUrl(disc.url);
    if (!safeUrl) continue;
    const meta = params.providerMap.reddit;
    evidence.push({
      id: `ev_${disc.id}`,
      source: "reddit",
      provider: meta.provider,
      endpoint: meta.endpoint,
      url: safeUrl,
      title: `[r/${disc.subreddit}] ${disc.title}`,
      snippet: disc.snippet,
      region: params.region,
      capturedAt: disc.capturedAt,
      observedAt: disc.createdAt,
      runId: disc.runId,
      freshness: params.redditFreshness ?? "live",
    });
  }

  return evidence;
}
