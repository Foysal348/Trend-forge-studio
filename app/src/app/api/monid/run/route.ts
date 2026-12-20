import { sumSettledReceipts } from "@/lib/monid/receipt-totals.mjs";
import { protectedApi } from "@/lib/security/api-access";
import { reserve, settle } from "@/lib/security/quota.mjs";
import { isDemoWorkspace, workspaceId } from "@/lib/security/workspace.mjs";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type {
  FreshnessState,
  MonidPreflightItem,
  MonidReceipt,
  NicheScanResult,
  NormalizedListing,
  PainTheme,
  RedditDiscussion,
  SourcePlatform,
  SourceRunSummary,
} from "@/types/trendforge";
import {
  buildCompositeCacheKey,
  getCacheEntry,
  setCacheEntry,
} from "@/lib/monid/cache";
import {
  inspectEndpoint,
  isDeferredOutput,
  pollRun,
  discoverEndpoints,
  isEndpointWhitelisted,
  MONID_DATA_ENDPOINTS,
  runMonidEndpoint,
} from "@/lib/monid/client";
import {
  buildEvidenceItems,
  normalize1688Payload,
  normalizeAmazonPayload,
  normalizeRedditPayload,
  normalizeTikTokShopPayload,
} from "@/lib/monid/normalizers";
import {
  computeHeatScore,
  matchListingsForArbitrage,
} from "@/lib/matcher/identity-matcher";

const ALL_DATA_SOURCES: SourcePlatform[] = [
  "tiktok_shop",
  "amazon",
  "1688",
  "reddit",
];

const DATA_CACHE_TTL_SEC = 1800; // 30 minutes
const PREFLIGHT_CACHE_TTL_SEC = 300; // 5 minutes

function regionToAmazonLocation(region: string): string {
  const upper = region.trim().toUpperCase();
  if (upper === "UK" || upper === "GB") return "United Kingdom";
  if (upper === "CA") return "Canada";
  if (upper === "DE") return "Germany";
  if (upper === "AU") return "Australia";
  return "United States";
}

function buildSourcePayload(
  source: SourcePlatform,
  niche: string,
  region: string
): { inputWrapper: "queryParams" | "body"; payload: Record<string, unknown> } {
  switch (source) {
    case "tiktok_shop":
      return {
        inputWrapper: "queryParams",
        payload: { query: niche, region },
      };
    case "amazon":
      return {
        inputWrapper: "body",
        payload: {
          keyword: niche,
          location_name: regionToAmazonLocation(region),
          language_name: "English (United States)",
        },
      };
    case "1688":
      return {
        inputWrapper: "body",
        payload: { query: niche, currency: "USD" },
      };
    case "reddit":
      return {
        inputWrapper: "body",
        payload: { query: niche, postedWithin: "this-year", limit: 10 },
      };
  }
}

async function getPreflightEstimate(
  source: SourcePlatform
): Promise<MonidPreflightItem> {
  const spec = MONID_DATA_ENDPOINTS[source];
  const cacheKey = buildCompositeCacheKey({
    provider: spec.provider,
    endpoint: spec.endpoint,
    query: "__preflight_inspect__",
    region: "GLOBAL",
    currency: "USD",
  });

  const cached = await getCacheEntry<MonidPreflightItem>(cacheKey);
  if (cached && cached.freshness === "cached") {
    return cached.entry.payload;
  }

  const discovered = await discoverEndpoints(`${source} product search ${spec.endpoint}`);
  const candidate = discovered.find(item=>item.provider===spec.provider && item.endpoint===spec.endpoint && isEndpointWhitelisted(item.provider,item.endpoint));
  const inspected = await inspectEndpoint(candidate?.provider??spec.provider,candidate?.endpoint??spec.endpoint,spec.source);
  await setCacheEntry(cacheKey, inspected, PREFLIGHT_CACHE_TTL_SEC);
  return inspected;
}

interface SourceExecutionResult {
  source: SourcePlatform;
  summary: SourceRunSummary;
  receipt: MonidReceipt;
  listings: NormalizedListing[];
  redditDiscussions: RedditDiscussion[];
  painThemes: PainTheme[];
  budgetBlocked: boolean;
}

async function handlePOST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      niche?: string;
      region?: string;
      maxCostUsd?: number;
      forceRefresh?: boolean;
      sources?: SourcePlatform[];
    };

    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Expected JSON object" }, { status: 400 });
    const niche = typeof body.niche === "string" ? body.niche.trim() : "";
    if (!niche) {
      return NextResponse.json(
        { error: "Missing required field: niche" },
        { status: 400 }
      );
    }

    const region =
      typeof body.region === "string" && body.region.trim()
        ? body.region.trim().toUpperCase()
        : "US";
    if (body.maxCostUsd !== undefined && (typeof body.maxCostUsd !== "number" || !Number.isFinite(body.maxCostUsd) || body.maxCostUsd < 0)) return NextResponse.json({ error: "Invalid maxCostUsd" }, { status: 400 });
    const rawMaxCostUsd =
      typeof body.maxCostUsd === "number" &&
      Number.isFinite(body.maxCostUsd) &&
      body.maxCostUsd >= 0
        ? body.maxCostUsd
        : 0.05;
    if(rawMaxCostUsd>25)return NextResponse.json({error:"Scan budget exceeds supported limit"},{status:400});
    const maxCostUsd = isDemoWorkspace(workspaceId()) ? Math.min(rawMaxCostUsd, 0.05) : rawMaxCostUsd;
    const forceRefresh = Boolean(body.forceRefresh);
    const requestedSources: SourcePlatform[] =
      Array.isArray(body.sources) && body.sources.length > 0
        ? Array.from(
            new Set(
              body.sources.filter((s): s is SourcePlatform =>
                ALL_DATA_SOURCES.includes(s)
              )
            )
          )
        : ALL_DATA_SOURCES;

    if (
      Array.isArray(body.sources) &&
      body.sources.length > 0 &&
      requestedSources.length === 0
    ) {
      return NextResponse.json(
        { error: "No valid sources provided in request" },
        { status: 400 }
      );
    }

    const scanId = `scan_${randomUUID().slice(0, 10)}`;
    const capturedAt = new Date().toISOString();

    // 1. Pre-check cache & preflight estimates to enforce cumulative maxCostUsd cap
    const preflightList = await Promise.all(
      requestedSources.map((src) => getPreflightEstimate(src))
    );
    const preflightMap = new Map<SourcePlatform, MonidPreflightItem>();
    requestedSources.forEach((src, idx) => {
      preflightMap.set(src, preflightList[idx]);
    });

    interface PlannedSource {
      source: SourcePlatform;
      cacheKey: string;
      cachedHit: Awaited<ReturnType<typeof getCacheEntry>> | null;
      estimatedCostUsd: number;
      allowedBudgetUsd: number;
      blockedReason?: string;
    }

    let cumulativeEstimatedCostUsd = 0;
    const planned: PlannedSource[] = [];

    for (const source of requestedSources) {
      const spec = MONID_DATA_ENDPOINTS[source];
      const preflight = preflightMap.get(source);
      const estimatedCostUsd =
        Math.max(preflight?.estimatedCostUsd ?? 0, spec.fallbackEstimatedCostUsd);
      const cacheKey = buildCompositeCacheKey({
        provider: spec.provider,
        endpoint: spec.endpoint,
        query: niche,
        region,
        currency: "USD",
      });

      const cachedHit = !forceRefresh ? await getCacheEntry(cacheKey) : null;
      const useFreshCache = cachedHit && cachedHit.freshness === "cached";

      if (!isEndpointWhitelisted(spec.provider, spec.endpoint)) {
        planned.push({
          source,
          cacheKey,
          cachedHit: null,
          estimatedCostUsd,
          allowedBudgetUsd: 0,
          blockedReason: `Endpoint ${spec.provider} ${spec.endpoint} is not whitelisted.`,
        });
        continue;
      }

      if (useFreshCache) {
        planned.push({
          source,
          cacheKey,
          cachedHit,
          estimatedCostUsd: 0,
          allowedBudgetUsd: 0,
        });
        continue;
      }

      if (cumulativeEstimatedCostUsd + estimatedCostUsd > maxCostUsd + 1e-9) {
        planned.push({
          source,
          cacheKey,
          cachedHit: null,
          estimatedCostUsd,
          allowedBudgetUsd: 0,
          blockedReason: `Cumulative estimated cost ($${(cumulativeEstimatedCostUsd + estimatedCostUsd).toFixed(4)}) exceeds maxCostUsd cap ($${maxCostUsd.toFixed(4)}).`,
        });
        continue;
      }

      cumulativeEstimatedCostUsd += estimatedCostUsd;

      planned.push({
        source,
        cacheKey,
        cachedHit: null,
        estimatedCostUsd,
        allowedBudgetUsd: estimatedCostUsd,
      });
    }

    // Distribute remaining budget slack proportionally across planned paid parallel calls
    // so sum(allowedBudgetUsd) <= maxCostUsd strictly even when all calls execute concurrently.
    const slackUsd = Math.max(0, maxCostUsd - cumulativeEstimatedCostUsd);
    if (cumulativeEstimatedCostUsd > 0 && slackUsd > 0) {
      for (const plan of planned) {
        if (!plan.blockedReason && !plan.cachedHit && plan.estimatedCostUsd > 0) {
          const share = slackUsd * (plan.estimatedCostUsd / cumulativeEstimatedCostUsd);
          plan.allowedBudgetUsd = Math.floor((plan.estimatedCostUsd + share) * 1e6) / 1e6;
        }
      }
    }

    const requestedReservation = planned.reduce((total,plan)=>total+(!plan.blockedReason&&!plan.cachedHit?plan.allowedBudgetUsd:0),0);
    const budgetReservation = requestedReservation > 0 ? await reserve(workspaceId(),"scan_paid",requestedReservation,30) : undefined;
    if (budgetReservation && !budgetReservation.allowed) for(const plan of planned) if(!plan.blockedReason&&!plan.cachedHit&&plan.allowedBudgetUsd>0){plan.blockedReason=budgetReservation.message;plan.allowedBudgetUsd=0;}

    // 2. Execute all planned sources in parallel via Promise.allSettled
    const settled = await Promise.allSettled(
      planned.map(async (plan): Promise<SourceExecutionResult> => {
        const spec = MONID_DATA_ENDPOINTS[plan.source];
        const preflight = preflightMap.get(plan.source);
        const nowIso = new Date().toISOString();

        // Blocked by whitelist or budget cap
        if (plan.blockedReason) {
          const receipt: MonidReceipt = {
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId: `blocked_${randomUUID().slice(0, 8)}`,
            source: plan.source,
            provider: spec.provider,
            endpoint: spec.endpoint,
            status: "BLOCKED",
            providerHttpStatus: null,
            estimatedCostUsd: plan.estimatedCostUsd,
            actualCostUsd: 0,
            billingModel:
              preflight?.billingModel ?? spec.fallbackBillingModel,
            currency: "USD",
            elapsedMs: 0,
            itemCount: 0,
            cached: false,
            capturedAt: nowIso,
            errorMessage: plan.blockedReason,
            zeroBilledOnError: true,
          };
          return {
            source: plan.source,
            summary: {
              status: "BLOCKED",
              freshness: "unavailable",
              count: 0,
              elapsedMs: 0,
              region,
              capturedAt: nowIso,
              error: plan.blockedReason,
            },
            receipt,
            listings: [],
            redditDiscussions: [],
            painThemes: [],
            budgetBlocked: true,
          };
        }

        // Fresh composite cache hit
        if (plan.cachedHit && plan.cachedHit.freshness === "cached") {
          const entry = plan.cachedHit.entry;
          const runId = entry.receipt?.runId ?? `cached_${randomUUID().slice(0, 8)}`;
          const ctx = {
            region,
            capturedAt: entry.capturedAt,
            freshness: "cached" as FreshnessState,
            runId,
          };

          let cachedPayload = entry.payload;
          if (isDeferredOutput(cachedPayload) && entry.receipt?.runId) {
            const recovered = await pollRun(entry.receipt.runId, { singleCheck: true, expectedProvider: spec.provider, expectedEndpoint: spec.endpoint });
            if (recovered.receipt.status === "COMPLETED" && !isDeferredOutput(recovered.data)) {
              cachedPayload = recovered.data;
              await setCacheEntry(plan.cacheKey, cachedPayload, DATA_CACHE_TTL_SEC, entry.receipt);
            }
          }
          const normalized = normalizeSourceData(plan.source, cachedPayload, ctx);
          const itemCount =
            plan.source === "reddit"
              ? normalized.redditDiscussions.length
              : normalized.listings.length;

          const receipt: MonidReceipt = {
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId,
            requestId: entry.receipt?.requestId,
            source: plan.source,
            provider: spec.provider,
            endpoint: spec.endpoint,
            status: "CACHED",
            providerHttpStatus: entry.receipt?.providerHttpStatus ?? 200,
            estimatedCostUsd: 0,
            actualCostUsd: 0,
            billingModel:
              entry.receipt?.billingModel ?? spec.fallbackBillingModel,
            currency: "USD",
            elapsedMs: 1,
            itemCount,
            cached: true,
            cacheAgeSec: plan.cachedHit.ageSec,
            capturedAt: entry.capturedAt,
          };

          return {
            source: plan.source,
            summary: {
              status: "CACHED",
              freshness: "cached",
              count: itemCount,
              elapsedMs: 1,
              region,
              capturedAt: entry.capturedAt,
              sampleNote: `Served from cache (${plan.cachedHit.ageSec}s old)`,
            },
            receipt,
            listings: normalized.listings,
            redditDiscussions: normalized.redditDiscussions,
            painThemes: normalized.painThemes,
            budgetBlocked: false,
          };
        }

        // Live Monid execution
        const { inputWrapper, payload } = buildSourcePayload(
          plan.source,
          niche,
          region
        );
        const runRes = await runMonidEndpoint({
          source: plan.source,
          provider: spec.provider,
          endpoint: spec.endpoint,
          inputWrapper: preflight?.inputWrapper ?? inputWrapper,
          payload,
          requiredFields: preflight?.requiredFields, inputSchema: preflight?.inputSchema,
          maxCostUsd: plan.allowedBudgetUsd,
          estimatedCostUsd: plan.estimatedCostUsd,
          billingModel:
            preflight?.billingModel ?? spec.fallbackBillingModel,
        });

        if (!runRes.ok) {
          return {
            source: plan.source,
            summary: {
              status: runRes.receipt.status,
              freshness: "unavailable",
              count: 0,
              elapsedMs: runRes.receipt.elapsedMs,
              region,
              capturedAt: runRes.receipt.capturedAt,
              error: runRes.receipt.errorMessage,
            },
            receipt: runRes.receipt,
            listings: [],
            redditDiscussions: [],
            painThemes: [],
            budgetBlocked: runRes.receipt.status === "BLOCKED",
          };
        }

        const ctx = {
          region,
          capturedAt: runRes.receipt.capturedAt,
          freshness: "live" as FreshnessState,
          runId: runRes.receipt.runId,
        };
        const normalized = normalizeSourceData(plan.source, runRes.data, ctx);
        const itemCount =
          plan.source === "reddit"
            ? normalized.redditDiscussions.length
            : normalized.listings.length;

        const finalReceipt: MonidReceipt = {
          ...runRes.receipt,
          itemCount,
        };

        await setCacheEntry(
          plan.cacheKey,
          runRes.data,
          DATA_CACHE_TTL_SEC,
          finalReceipt
        );

        return {
          source: plan.source,
          summary: {
            status: finalReceipt.status,
            freshness: "live",
            count: itemCount,
            elapsedMs: finalReceipt.elapsedMs,
            region,
            capturedAt: finalReceipt.capturedAt,
          },
          receipt: finalReceipt,
          listings: normalized.listings,
          redditDiscussions: normalized.redditDiscussions,
          painThemes: normalized.painThemes,
          budgetBlocked: false,
        };
      })
    );

    // 3. Aggregate results
    const sourcesSummary = {} as Record<SourcePlatform, SourceRunSummary>;
    for (const src of ALL_DATA_SOURCES) {
      sourcesSummary[src] = {
        status: "BLOCKED",
        freshness: "unavailable",
        count: 0,
        elapsedMs: 0,
        region,
        capturedAt,
        sampleNote: "Not requested in this scan",
      };
    }

    const listings: NormalizedListing[] = [];
    const redditDiscussions: RedditDiscussion[] = [];
    const painThemes: PainTheme[] = [];
    const receipts: MonidReceipt[] = [];
    let budgetBlocked = false;

    for (const outcome of settled) {
      if (outcome.status === "fulfilled") {
        const res = outcome.value;
        sourcesSummary[res.source] = res.summary;
        receipts.push(res.receipt);
        listings.push(...res.listings);
        redditDiscussions.push(...res.redditDiscussions);
        painThemes.push(...res.painThemes);
        if (res.budgetBlocked) budgetBlocked = true;
      }
    }

    // 4. Identity Matcher + Heat Score + Evidence
    // When retail sources (e.g. Wave 2 Amazon-only) run without 1688 in requestedSources,
    // load cached 1688 wholesale offers for this niche so retail items still match against 1688.
    let listingsForMatching = listings;
    const hasRetail = listings.some(
      (l) => l.platform === "amazon" || l.platform === "tiktok_shop"
    );
    const has1688 = listings.some((l) => l.platform === "1688");
    if (hasRetail && !has1688 && !requestedSources.includes("1688")) {
      const spec1688 = MONID_DATA_ENDPOINTS["1688"];
      const cacheKey1688 = buildCompositeCacheKey({
        provider: spec1688.provider,
        endpoint: spec1688.endpoint,
        query: niche,
        region,
        currency: "USD",
      });
      const cached1688 = await getCacheEntry(cacheKey1688);
      if (cached1688) {
        const cached1688Listings = normalize1688Payload(
          cached1688.entry.payload,
          {
            region,
            capturedAt: cached1688.entry.capturedAt,
            freshness: cached1688.freshness,
            runId: cached1688.entry.receipt?.runId ?? `cached_1688_${scanId}`,
          }
        );
        if (cached1688Listings.length > 0) {
          listingsForMatching = [...listings, ...cached1688Listings];
        }
      }
    }

    const { arbitrageRows, needsReviewRows } =
      matchListingsForArbitrage(listingsForMatching);

    const overallFreshness = computeOverallFreshness(
      requestedSources.map((s) => sourcesSummary[s].freshness)
    );

    const heatScore = computeHeatScore(
      listings,
      arbitrageRows,
      redditDiscussions,
      painThemes,
      overallFreshness,
      capturedAt
    );

    const providerMap: Record<
      SourcePlatform,
      { provider: string; endpoint: string }
    > = {
      tiktok_shop: {
        provider: MONID_DATA_ENDPOINTS.tiktok_shop.provider,
        endpoint: MONID_DATA_ENDPOINTS.tiktok_shop.endpoint,
      },
      amazon: {
        provider: MONID_DATA_ENDPOINTS.amazon.provider,
        endpoint: MONID_DATA_ENDPOINTS.amazon.endpoint,
      },
      "1688": {
        provider: MONID_DATA_ENDPOINTS["1688"].provider,
        endpoint: MONID_DATA_ENDPOINTS["1688"].endpoint,
      },
      reddit: {
        provider: MONID_DATA_ENDPOINTS.reddit.provider,
        endpoint: MONID_DATA_ENDPOINTS.reddit.endpoint,
      },
    };

    const evidence = buildEvidenceItems({
      listings,
      redditDiscussions,
      providerMap,
      region,
      redditFreshness: sourcesSummary.reddit.freshness,
    });

    const totalEstimatedCostUsd = Number(
      receipts.reduce((sum, r) => sum + r.estimatedCostUsd, 0).toFixed(6)
    );
    const totalActualCostUsd = sumSettledReceipts(receipts);

    if (budgetReservation?.allowed) await settle(budgetReservation,totalActualCostUsd,receipts.every(receipt=>receipt.cached||receipt.reconciliationStatus==="settled"||receipt.reconciliationStatus==="zero_on_error"||(receipt.status==="BLOCKED"&&receipt.reconciliationStatus!=="unreconciled")));

    const result: NicheScanResult = {
      scanId,
      niche,
      region,
      maxCostUsd,
      capturedAt,
      heatScore,
      sources: sourcesSummary,
      listings,
      arbitrageRows,
      needsReviewRows,
      redditDiscussions,
      painThemes,
      receipts,
      evidence,
      totalEstimatedCostUsd,
      totalActualCostUsd,
      budgetBlocked,
    };

    return NextResponse.json(result);
  } catch {
    const message = "Unexpected error running Monid scan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function normalizeSourceData(
  source: SourcePlatform,
  raw: unknown,
  ctx: {
    region: string;
    capturedAt: string;
    freshness: FreshnessState;
    runId: string;
  }
): {
  listings: NormalizedListing[];
  redditDiscussions: RedditDiscussion[];
  painThemes: PainTheme[];
} {
  switch (source) {
    case "tiktok_shop":
      return {
        listings: normalizeTikTokShopPayload(raw, ctx),
        redditDiscussions: [],
        painThemes: [],
      };
    case "amazon":
      return {
        listings: normalizeAmazonPayload(raw, ctx),
        redditDiscussions: [],
        painThemes: [],
      };
    case "1688":
      return {
        listings: normalize1688Payload(raw, ctx),
        redditDiscussions: [],
        painThemes: [],
      };
    case "reddit": {
      const { discussions, painThemes } = normalizeRedditPayload(raw, ctx);
      return {
        listings: [],
        redditDiscussions: discussions,
        painThemes,
      };
    }
  }
}

function computeOverallFreshness(states: FreshnessState[]): FreshnessState {
  if (states.some((s) => s === "live")) return "live";
  if (states.some((s) => s === "cached")) return "cached";
  if (states.some((s) => s === "stale")) return "stale";
  return "unavailable";
}

export const POST = protectedApi(handlePOST, {route:"scan",requests:30,receiptResponse:true});
