import type {
  ArbitrageRow,
  FreshnessState,
  HeatScoreBreakdown,
  MatchStatus,
  NormalizedListing,
  PainTheme,
  RedditDiscussion,
} from "@/types/trendforge";

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "your",
  "new",
  "best",
  "hot",
  "sale",
  "free",
  "shipping",
  "high",
  "quality",
  "mini",
  "pro",
  "plus",
  "max",
  "ultra",
  "set",
  "pack",
  "pcs",
  "piece",
  "pieces",
  "of",
  "in",
  "on",
  "to",
  "by",
  "a",
  "an",
  "or",
  "at",
  "home",
  "travel",
  "gift",
  "upgraded",
  "version",
  "2024",
  "2025",
  "2026",
]);

const ACCESSORY_TERMS = [
  "replacement",
  "spare",
  "accessory",
  "accessories",
  "lid only",
  "blade only",
  "cup only",
  "cable",
  "charger only",
  "adapter",
  "carrying case",
  "storage bag",
  "pouch",
  "cover only",
  "sleeve",
  "brush",
  "filter",
  "gasket",
  "seal ring",
  "o-ring",
  "stand only",
  "holder only",
];

const COLOR_VARIANTS = [
  "black",
  "white",
  "pink",
  "blue",
  "green",
  "red",
  "purple",
  "grey",
  "gray",
  "silver",
  "gold",
  "beige",
  "mint",
  "yellow",
  "orange",
  "navy",
];

function tokenizeTitle(title: string): string[] {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  return Array.from(new Set(words));
}

function isAccessoryListing(title: string): boolean {
  const lower = title.toLowerCase();
  return ACCESSORY_TERMS.some((term) => lower.includes(term));
}

function extractCapacityOrSize(title: string): string | null {
  const match = title.match(/\b(\d+(?:\.\d+)?)\s?(ml|oz|l|w|mah|mm|cm|inch|in)\b/i);
  if (!match) return null;
  return `${match[1]}${match[2].toLowerCase()}`;
}

function extractColor(title: string): string | null {
  const lower = title.toLowerCase();
  for (const color of COLOR_VARIANTS) {
    if (new RegExp(`\\b${color}\\b`, "i").test(lower)) {
      return color;
    }
  }
  return null;
}

function extractModelToken(title: string): string | null {
  const match = title.match(/\b([a-z]{1,3}[-]?\d{2,4}[a-z]?)\b/i);
  return match ? match[1].toLowerCase() : null;
}

interface PairEvaluation {
  wholesale: NormalizedListing;
  matchStatus: MatchStatus;
  confidence: number;
  matchedFields: string[];
  mismatchedFields: string[];
  explanation: string;
}

function evaluatePair(
  retail: NormalizedListing,
  wholesale: NormalizedListing
): PairEvaluation {
  const retailTokens = tokenizeTitle(retail.title);
  const wholesaleTokens = tokenizeTitle(wholesale.title);
  const wholesaleSet = new Set(wholesaleTokens);

  const shared = retailTokens.filter((t) => wholesaleSet.has(t));
  const unionSize = new Set([...retailTokens, ...wholesaleTokens]).size;
  const jaccard = unionSize > 0 ? shared.length / unionSize : 0;
  const containment =
    Math.min(retailTokens.length, wholesaleTokens.length) > 0
      ? shared.length / Math.min(retailTokens.length, wholesaleTokens.length)
      : 0;

  const matchedFields: string[] = [];
  const mismatchedFields: string[] = [];

  if (shared.length > 0) {
    matchedFields.push(`tokens(${shared.slice(0, 4).join(", ")})`);
  }

  // Pack count check
  const samePack = retail.packCount === wholesale.packCount;
  if (samePack) {
    matchedFields.push(`packCount(${retail.packCount})`);
  } else {
    mismatchedFields.push(
      `packCount(retail:${retail.packCount} vs 1688:${wholesale.packCount})`
    );
  }

  // Accessory vs main product check
  const retailAccessory = isAccessoryListing(retail.title);
  const wholesaleAccessory = isAccessoryListing(wholesale.title);
  const accessoryMismatch = retailAccessory !== wholesaleAccessory;
  if (accessoryMismatch) {
    mismatchedFields.push("accessory_vs_main_product");
  }

  // Brand check
  if (retail.brand && wholesale.brand) {
    if (retail.brand.toLowerCase() === wholesale.brand.toLowerCase()) {
      matchedFields.push(`brand(${retail.brand})`);
    } else {
      mismatchedFields.push(
        `brand(${retail.brand} vs ${wholesale.brand})`
      );
    }
  }

  // Model check
  const retailModel = retail.model ?? extractModelToken(retail.title);
  const wholesaleModel = wholesale.model ?? extractModelToken(wholesale.title);
  if (retailModel && wholesaleModel) {
    if (retailModel.toLowerCase() === wholesaleModel.toLowerCase()) {
      matchedFields.push(`model(${retailModel})`);
    } else {
      mismatchedFields.push(`model(${retailModel} vs ${wholesaleModel})`);
    }
  }

  // Capacity / size variant check
  const retailCap = extractCapacityOrSize(retail.title);
  const wholesaleCap = extractCapacityOrSize(wholesale.title);
  if (retailCap && wholesaleCap) {
    if (retailCap === wholesaleCap) {
      matchedFields.push(`spec(${retailCap})`);
    } else {
      mismatchedFields.push(`spec(${retailCap} vs ${wholesaleCap})`);
    }
  }

  // Color variant check (informational)
  const retailColor = extractColor(retail.title);
  const wholesaleColor = extractColor(wholesale.title);
  if (retailColor && wholesaleColor && retailColor === wholesaleColor) {
    matchedFields.push(`color(${retailColor})`);
  }

  // Confidence score 0-100
  let confidence = Math.round(jaccard * 55 + containment * 45);
  if (samePack) confidence += 10;
  if (retailCap && wholesaleCap && retailCap === wholesaleCap) confidence += 10;
  if (retailModel && wholesaleModel && retailModel.toLowerCase() === wholesaleModel.toLowerCase()) {
    confidence += 15;
  }
  if (!samePack) confidence -= 35;
  if (accessoryMismatch) confidence -= 45;
  if (retailCap && wholesaleCap && retailCap !== wholesaleCap) confidence -= 15;
  confidence = Math.max(0, Math.min(100, confidence));

  // Classify MatchStatus
  let matchStatus: MatchStatus;
  let explanation: string;

  if (mismatchedFields.length > 0) {
    matchStatus = "NOT_COMPARABLE";
    explanation = !samePack
      ? `Pack count differs (retail ${retail.packCount}-pack vs 1688 ${wholesale.packCount}-pack).`
      : `Product attributes conflict: ${mismatchedFields.join(", ")}.`;
  } else if (
    shared.length >= 2 &&
    (confidence >= 72 || (shared.length >= 3 && containment >= 0.45))
  ) {
    matchStatus = "MATCH_CONFIRMED";
    explanation = `Strong product match on ${shared.slice(0, 4).join(", ")} with matching ${retail.packCount}-pack unit basis.`;
  } else if (
    shared.length >= 1 &&
    (confidence >= 38 || containment >= 0.25 || jaccard >= 0.14)
  ) {
    matchStatus = "MATCH_POSSIBLE";
    explanation = `Moderate lexical overlap (${shared.slice(0, 3).join(", ")}); verify specs/variant before sourcing.`;
  } else {
    matchStatus = "NOT_COMPARABLE";
    explanation =
      "Insufficient attribute overlap with available 1688 wholesale offers.";
  }

  return {
    wholesale,
    matchStatus,
    confidence,
    matchedFields,
    mismatchedFields,
    explanation,
  };
}

export function matchListingsForArbitrage(listings: NormalizedListing[]): {
  arbitrageRows: ArbitrageRow[];
  needsReviewRows: ArbitrageRow[];
} {
  const retailListings = listings.filter(
    (l): l is NormalizedListing & { platform: "amazon" | "tiktok_shop" } =>
      l.platform === "amazon" || l.platform === "tiktok_shop"
  );
  const wholesaleListings = listings.filter((l) => l.platform === "1688");

  const arbitrageRows: ArbitrageRow[] = [];
  const needsReviewRows: ArbitrageRow[] = [];

  for (const retail of retailListings) {
    let best: PairEvaluation | null = null;

    for (const wholesale of wholesaleListings) {
      const candidate = evaluatePair(retail, wholesale);
      if (
        !best ||
        rankStatus(candidate.matchStatus) > rankStatus(best.matchStatus) ||
        (rankStatus(candidate.matchStatus) === rankStatus(best.matchStatus) &&
          candidate.confidence > best.confidence)
      ) {
        best = candidate;
      }
    }

    const wholesaleListing = best ? best.wholesale : null;
    const matchStatus: MatchStatus = best ? best.matchStatus : "NOT_COMPARABLE";
    const matchConfidence = best ? best.confidence : 0;
    const matchedFields = best ? best.matchedFields : [];
    const mismatchedFields = best
      ? best.mismatchedFields
      : ["no_1688_wholesale_match"];
    const matchExplanation = best
      ? best.explanation
      : "No 1688 wholesale offers available to compare.";

    const retailUnitPriceUsd = retail.unitPriceUsd;
    const wholesaleUnitPriceUsd = wholesaleListing?.unitPriceUsd ?? null;

    let grossSpreadUsd: number | null = null;
    let grossSpreadPct: number | null = null;
    if (
      retailUnitPriceUsd !== null &&
      wholesaleUnitPriceUsd !== null &&
      Number.isFinite(retailUnitPriceUsd) &&
      Number.isFinite(wholesaleUnitPriceUsd) &&
      retailUnitPriceUsd > 0 &&
      wholesaleUnitPriceUsd > 0 &&
      matchStatus !== "NOT_COMPARABLE"
    ) {
      grossSpreadUsd = Number(
        (retailUnitPriceUsd - wholesaleUnitPriceUsd).toFixed(2)
      );
      grossSpreadPct = Number(
        (((retailUnitPriceUsd - wholesaleUnitPriceUsd) / retailUnitPriceUsd) * 100).toFixed(1)
      );
    }

    const needsReview =
      matchStatus !== "MATCH_CONFIRMED" ||
      wholesaleListing === null ||
      retailUnitPriceUsd === null ||
      wholesaleUnitPriceUsd === null;

    const row: ArbitrageRow = {
      id: `arb_${retail.id}`,
      canonicalTitle: retail.title,
      retailPlatform: retail.platform,
      retailListing: retail,
      wholesaleListing,
      matchStatus,
      matchConfidence,
      matchedFields,
      mismatchedFields,
      matchExplanation,
      retailUnitPriceUsd,
      wholesaleUnitPriceUsd,
      grossSpreadUsd,
      grossSpreadPct,
      moq: wholesaleListing?.moq ?? null,
      needsReview,
    };

    if (needsReview) {
      needsReviewRows.push(row);
    } else {
      arbitrageRows.push(row);
    }
  }

  // Sort comparable arbitrage rows: MATCH_CONFIRMED first, then grossSpreadUsd desc
  arbitrageRows.sort((a, b) => {
    const statusDiff = rankStatus(b.matchStatus) - rankStatus(a.matchStatus);
    if (statusDiff !== 0) return statusDiff;
    return (b.grossSpreadUsd ?? -Infinity) - (a.grossSpreadUsd ?? -Infinity);
  });

  // Sort needsReviewRows by matchConfidence desc
  needsReviewRows.sort((a, b) => b.matchConfidence - a.matchConfidence);

  return { arbitrageRows, needsReviewRows };
}

function rankStatus(status: MatchStatus): number {
  if (status === "MATCH_CONFIRMED") return 2;
  if (status === "MATCH_POSSIBLE") return 1;
  return 0;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function computeHeatScore(
  listings: NormalizedListing[],
  arbitrageRows: ArbitrageRow[],
  redditDiscussions: RedditDiscussion[],
  painThemes: PainTheme[],
  freshness: FreshnessState,
  capturedAt: string
): HeatScoreBreakdown {
  const amazonListings = listings.filter((l) => l.platform === "amazon");
  const tiktokListings = listings.filter((l) => l.platform === "tiktok_shop");

  // 1. Demand Score (0-100)
  const amazonBoughtSum = amazonListings.reduce(
    (sum, l) =>
      sum +
      (typeof l.soldCountNumeric === "number" && Number.isFinite(l.soldCountNumeric)
        ? Math.max(0, l.soldCountNumeric)
        : 0),
    0
  );
  const tiktokSoldSum = tiktokListings.reduce(
    (sum, l) =>
      sum +
      (typeof l.soldCountNumeric === "number" && Number.isFinite(l.soldCountNumeric)
        ? Math.max(0, l.soldCountNumeric)
        : 0),
    0
  );
  const redditEngagement = redditDiscussions.reduce(
    (sum, d) =>
      sum +
      (Number.isFinite(d.score) ? d.score : 0) +
      (Number.isFinite(d.commentCount) ? d.commentCount * 2 : 0),
    0
  );

  let demandScore = 20;
  if (amazonBoughtSum >= 10_000) demandScore += 40;
  else if (amazonBoughtSum >= 2_000) demandScore += 30;
  else if (amazonBoughtSum >= 500) demandScore += 20;
  else if (amazonBoughtSum > 0) demandScore += 10;

  if (tiktokSoldSum >= 50_000) demandScore += 25;
  else if (tiktokSoldSum >= 5_000) demandScore += 18;
  else if (tiktokSoldSum > 0) demandScore += 10;

  if (redditEngagement >= 200) demandScore += 15;
  else if (redditEngagement >= 40) demandScore += 10;
  else if (redditDiscussions.length > 0) demandScore += 5;

  if (amazonListings.length === 0 && tiktokListings.length === 0) {
    demandScore = 10;
  }
  demandScore = Math.max(0, Math.min(100, Math.round(demandScore)));

  // 2. Margin Score (0-100)
  const positiveSpreads = arbitrageRows
    .map((r) => r.grossSpreadPct)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const medianSpreadPct = median(positiveSpreads);
  const confirmedCount = arbitrageRows.filter(
    (r) => r.matchStatus === "MATCH_CONFIRMED"
  ).length;

  let marginScore = 15;
  if (positiveSpreads.length > 0) {
    if (medianSpreadPct >= 75) marginScore = 92;
    else if (medianSpreadPct >= 65) marginScore = 82;
    else if (medianSpreadPct >= 55) marginScore = 70;
    else if (medianSpreadPct >= 40) marginScore = 52;
    else if (medianSpreadPct >= 25) marginScore = 35;
    else marginScore = 20;

    if (confirmedCount >= 3) marginScore = Math.min(100, marginScore + 6);
  }
  marginScore = Math.max(0, Math.min(100, Math.round(marginScore)));

  // 3. Competition Score (0-100; higher = healthier room to differentiate)
  const retailCount = amazonListings.length + tiktokListings.length;
  const ratings = [...amazonListings, ...tiktokListings]
    .map((l) => l.rating)
    .filter(
      (r): r is number => r !== null && r !== undefined && Number.isFinite(r)
    );
  const avgRating =
    ratings.length > 0
      ? ratings.reduce((s, v) => s + v, 0) / ratings.length
      : null;

  let competitionScore = 55;
  if (retailCount === 0) {
    competitionScore = 40;
  } else if (retailCount <= 25) {
    competitionScore = 75;
  } else if (retailCount <= 60) {
    competitionScore = 62;
  } else {
    competitionScore = 48;
  }
  // Lower average rating indicates incumbents leave room for a better SKU
  if (avgRating !== null) {
    if (avgRating < 4.1) competitionScore += 15;
    else if (avgRating < 4.4) competitionScore += 8;
    else if (avgRating >= 4.7) competitionScore -= 10;
  }
  competitionScore = Math.max(0, Math.min(100, Math.round(competitionScore)));

  // 4. Pain Opportunity Score (0-100)
  const negOrMixedCount = redditDiscussions.filter(
    (d) => d.sentiment === "negative" || d.sentiment === "mixed"
  ).length;
  const highSeverityCount = painThemes.filter(
    (t) => t.severity === "high"
  ).length;

  let painOpportunityScore = 25;
  if (redditDiscussions.length > 0) {
    painOpportunityScore =
      35 +
      Math.min(30, painThemes.length * 10) +
      Math.min(20, highSeverityCount * 10) +
      Math.min(15, Math.round((negOrMixedCount / redditDiscussions.length) * 15));
  }
  painOpportunityScore = Math.max(
    0,
    Math.min(100, Math.round(painOpportunityScore))
  );

  // Weighted Total
  const total = Math.round(
    demandScore * 0.3 +
      marginScore * 0.35 +
      competitionScore * 0.15 +
      painOpportunityScore * 0.2
  );

  let verdict: HeatScoreBreakdown["verdict"];
  if (total >= 72 && arbitrageRows.length > 0) {
    verdict = "STRONG_BUY";
  } else if (total >= 52) {
    verdict = "WATCH";
  } else if (total >= 35) {
    verdict = "CAUTION";
  } else {
    verdict = "AVOID";
  }

  const rationale: string[] = [
    `Demand (${demandScore}/100): ${amazonBoughtSum.toLocaleString()} Amazon past-month units and ${tiktokSoldSum.toLocaleString()} TikTok Shop lifetime units across ${retailCount} retail listings.`,
    arbitrageRows.length > 0
      ? `Margin (${marginScore}/100): ${arbitrageRows.length} comparable retail-to-1688 matches (${confirmedCount} confirmed) with ${medianSpreadPct.toFixed(1)}% median gross spread.`
      : `Margin (${marginScore}/100): No comparable retail-to-1688 price matches yet; verify wholesale pricing before committing.`,
    avgRating !== null
      ? `Competition (${competitionScore}/100): ${retailCount} active retail listings averaging ${avgRating.toFixed(2)}★ (lower incumbent ratings create differentiation headroom).`
      : `Competition (${competitionScore}/100): ${retailCount} active retail listings observed.`,
    redditDiscussions.length > 0
      ? `Buyer Pain (${painOpportunityScore}/100): ${painThemes.length} recurring pain themes extracted from ${redditDiscussions.length} Reddit discussions (${negOrMixedCount} negative/mixed).`
      : `Buyer Pain (${painOpportunityScore}/100): Limited Reddit discussion signal for this query.`,
  ];

  return {
    total,
    demandScore,
    marginScore,
    competitionScore,
    painOpportunityScore,
    verdict,
    rationale,
    freshness,
    capturedAt,
  };
}
