// Shared Type Contract for TrendForge Studio
// Locked in Phase 0 so all 4 parallel agents share exact interfaces without file conflicts.

export type FreshnessState = "live" | "cached" | "stale" | "unavailable";

export type ValueOrigin =
  | "observed"
  | "user_assumption"
  | "estimated"
  | "unknown";

export type SourcePlatform = "tiktok_shop" | "amazon" | "1688" | "reddit";

export type MonidBillingModel =
  | "PER_CALL"
  | "PER_RESULT"
  | "PER_TOKEN"
  | "PER_SECOND"
  | "FREE"
  | "UNKNOWN";

export type MonidHealthStatus = "healthy" | "stable" | "degraded" | "unknown";

export type MonidRunStatus =
  | "CREATED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "BLOCKED"
  | "TIMEOUT"
  | "PROVIDER_ERROR"
  | "CACHED";

export interface MonidPreflightItem {
  source: SourcePlatform | "minimax" | "elevenlabs" | "heygen";
  provider: string;
  endpoint: string;
  estimatedCostUsd: number;
  billingModel: MonidBillingModel;
  health: MonidHealthStatus;
  p50Ms?: number | null;
  p95Ms?: number | null;
  inputWrapper: "queryParams" | "body";
  requiredFields: string[];
  inputSchema?: Record<string, unknown>;
  checkedAt: string;
}

export interface MonidReceipt {
  id: string;
  runId: string;
  requestId?: string;
  source: SourcePlatform | "minimax" | "elevenlabs" | "heygen";
  provider: string;
  endpoint: string;
  status: MonidRunStatus;
  providerHttpStatus?: number | null;
  estimatedCostUsd: number;
  actualCostUsd: number;
  billingModel: MonidBillingModel;
  currency: string;
  elapsedMs: number;
  itemCount: number;
  cached: boolean;
  cacheAgeSec?: number;
  capturedAt: string;
  errorMessage?: string;
  zeroBilledOnError?: boolean;
  failoverFrom?: string;
  reconciliationStatus?: "settled" | "unreconciled" | "zero_on_error";
  envelopeHash?: string;
  previousReceiptHash?: string;
  errorCategory?:
    | "schema_validation"
    | "downstream_engine"
    | "provider_error"
    | "budget_blocked"
    | "network";
}

export interface WalletBalance {
  balanceUsd: number | null;
  currency: string;
  checkedAt: string;
  lowBalance: boolean;
  error?: string;
}

export interface EvidenceItem {
  id: string;
  source: SourcePlatform;
  provider: string;
  endpoint: string;
  url: string; // Strictly http:// or https:// sanitized
  title: string;
  snippet?: string;
  region: string;
  capturedAt: string;
  observedAt?: string;
  runId: string;
  freshness: FreshnessState;
  sampleCount?: number;
}

export interface NormalizedListing {
  id: string;
  platform: Exclude<SourcePlatform, "reddit">;
  title: string;
  url?: string;
  imageUrl?: string;
  videoUrl?: string;
  priceUsd: number | null; // Never default missing price to 0
  originalPrice?: number | null;
  originalCurrency?: string;
  unitPriceUsd: number | null;
  packCount: number;
  variant?: string;
  brand?: string;
  model?: string;
  asin?: string;
  rating?: number | null;
  reviewCount?: number | null;
  soldCountLabel?: string;
  soldCountNumeric?: number | null;
  soldWindowNote: string; // e.g. "Bought in past month" or "Lifetime snapshot (no window)"
  moq?: number | null;
  sellerName?: string;
  region: string;
  capturedAt: string;
  freshness: FreshnessState;
  runId: string;
}

export interface RedditDiscussion {
  id: string;
  title: string;
  subreddit: string;
  url: string;
  score: number;
  commentCount: number;
  snippet: string;
  sentiment: "positive" | "negative" | "mixed";
  painPoint?: string;
  createdAt?: string;
  capturedAt: string;
  runId: string;
}

export interface PainTheme {
  id: string;
  theme: string;
  frequency: number;
  severity: "high" | "medium" | "low";
  quotes: string[];
  sourceUrls: string[];
}

export interface HeatScoreBreakdown {
  total: number; // 0-100
  demandScore: number; // 0-100
  marginScore: number; // 0-100
  competitionScore: number; // 0-100
  painOpportunityScore: number; // 0-100
  verdict: "STRONG_BUY" | "WATCH" | "CAUTION" | "AVOID";
  rationale: string[];
  freshness: FreshnessState;
  capturedAt: string;
}

export type MatchStatus =
  | "MATCH_CONFIRMED"
  | "MATCH_POSSIBLE"
  | "NOT_COMPARABLE";

export interface ArbitrageRow {
  id: string;
  canonicalTitle: string;
  retailPlatform: "amazon" | "tiktok_shop";
  retailListing: NormalizedListing;
  wholesaleListing: NormalizedListing | null;
  matchStatus: MatchStatus;
  matchConfidence: number; // 0-100
  matchedFields: string[];
  mismatchedFields: string[];
  matchExplanation: string;
  retailUnitPriceUsd: number | null;
  wholesaleUnitPriceUsd: number | null;
  grossSpreadUsd: number | null;
  grossSpreadPct: number | null;
  moq: number | null;
  needsReview: boolean;
}

export interface SourceRunSummary {
  status: MonidRunStatus;
  freshness: FreshnessState;
  count: number;
  elapsedMs: number;
  region: string;
  capturedAt: string;
  sampleNote?: string;
  error?: string;
}

export interface NicheScanResult {
  scanId: string;
  niche: string;
  region: string;
  maxCostUsd: number;
  capturedAt: string;
  heatScore: HeatScoreBreakdown;
  sources: Record<SourcePlatform, SourceRunSummary>;
  listings: NormalizedListing[];
  arbitrageRows: ArbitrageRow[];
  needsReviewRows: ArbitrageRow[];
  redditDiscussions: RedditDiscussion[];
  painThemes: PainTheme[];
  receipts: MonidReceipt[];
  evidence: EvidenceItem[];
  totalEstimatedCostUsd: number;
  totalActualCostUsd: number;
  budgetBlocked: boolean;
}

export interface MarginInput {
  skuId?: string;
  skuTitle?: string;
  sellingPriceUsd: number;
  supplierUnitCostUsd: number;
  moq: number;
  freightPerUnitUsd: number;
  dutyRatePct: number;
  prepPerUnitUsd: number;
  marketplaceFeePct: number;
  paymentFeePct: number;
  adCpaUsd: number;
  returnRatePct: number;
  otherCostPerUnitUsd?: number;
  origins?: Partial<Record<string, ValueOrigin>>;
}

export interface MarginScenario {
  name: "base" | "upside" | "downside";
  label: string;
  assumptionsNote: string;
  sellingPriceUsd: number;
  adCpaUsd: number;
  landedUnitCostUsd: number;
  totalFeesPerUnitUsd: number;
  expectedReturnCostPerUnitUsd: number;
  contributionProfitPerUnitUsd: number;
  contributionMarginPct: number | null;
  roiPct: number | null;
  breakEvenPriceUsd: number;
  breakEvenRoas: number | null;
  cashTiedUpUsd: number;
  monthlyNetProfitAtMoqUsd: number;
  profitable: boolean;
}

export interface MarginSensitivityPoint {
  adCpaUsd: number;
  profitPerUnitUsd: number;
  marginPct: number | null;
}

export interface MarginOutput {
  base: MarginScenario;
  upside: MarginScenario;
  downside: MarginScenario;
  sensitivityPoints: MarginSensitivityPoint[];
  warnings: string[];
  assumptionsIncomplete: boolean;
  excludedCosts: string[];
  computedAt: string;
  llmTokensUsed: 0;
}

export interface WatchlistSnapshot {
  snapshotId: string;
  capturedAt: string;
  retailPriceUsd: number | null;
  wholesalePriceUsd: number | null;
  soldCountNumeric: number | null;
  contributionMarginPct: number | null;
  heatScore: number;
  freshness: FreshnessState;
  receiptIds: string[];
}

export interface WatchlistDelta {
  retailPriceDeltaUsd: number | null;
  wholesalePriceDeltaUsd: number | null;
  marginDeltaPct: number | null;
  heatScoreDelta: number | null;
  fromCapturedAt: string;
  toCapturedAt: string;
  summary: string;
  hasComparableData: boolean;
}

export interface WatchlistItem {
  id: string;
  niche: string;
  skuId: string;
  wholesaleListingId?: string;
  marginAssumptions?: MarginInput;
  title: string;
  retailPlatform: "amazon" | "tiktok_shop";
  matchStatus: MatchStatus;
  imageUrl?: string;
  createdAt: string;
  snapshots: WatchlistSnapshot[];
  latestDelta: WatchlistDelta | null;
}

export type CreativeModality = "brief" | "image" | "voice" | "video";

export interface AdBrief {
  headline: string;
  targetAudience: string;
  positioningAngle: string;
  hooks: string[];
  script30s: string;
  allowedClaims: string[];
  claimsToAvoid: string[];
  cta: string;
  groundedPainPoints: string[];
  sourceEvidenceIds: string[];
  trademarkRiskTerms?: string[];
  trademarkNotice?: string;
}

export interface PersistedMediaAsset {
  id: string;
  modality: "image" | "voice" | "video";
  localUrl: string;
  remoteUrl?: string;
  mimeType: string;
  provider: string;
  endpoint: string;
  runId: string;
  estimatedCostUsd: number;
  actualCostUsd: number;
  status: "ready" | "generating" | "failed" | "fallback";
  isFallback?: boolean;
  fallbackLabel?: string;
  createdAt: string;
  error?: string;
}

export interface CreativePack {
  id: string;
  skuId: string;
  skuTitle: string;
  niche: string;
  passedEconomicsGate: boolean;
  economicsWarning?: string;
  marginPctAtCreation: number | null;
  brief: AdBrief;
  image?: PersistedMediaAsset;
  voice?: PersistedMediaAsset;
  video?: PersistedMediaAsset;
  receipts: MonidReceipt[];
  createdAt: string;
}

export interface RunStepProgress {
  id: string;
  source: SourcePlatform | CreativeModality;
  label: string;
  status: "pending" | "running" | "done" | "cached" | "error" | "blocked";
  detail?: string;
  elapsedMs?: number;
  costUsd?: number;
}
