import { protectedApi, requestBudget } from "@/lib/security/api-access";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { inspectEndpoint, MONID_DATA_ENDPOINTS, runMonidEndpoint } from "@/lib/monid/client";
import { normalize1688Payload, normalizeAmazonPayload, normalizeTikTokShopPayload } from "@/lib/monid/normalizers";
import { calculateMargin } from "@/lib/margin/engine";
import { appendSnapshot, getWatchlistItem } from "@/lib/watchlist/store";
import type {
  FreshnessState,
  NormalizedListing,
  MonidReceipt,
  WatchlistSnapshot,
} from "@/types/trendforge";

export const runtime = "nodejs";

const RefreshBodySchema = z.object({
  liveRefresh: z.boolean().optional().default(false),
  maxCostUsd: z.number().finite().positive().max(5).optional().default(0.05),
  retailPriceUsd: z.number().finite().nullable().optional(),
  wholesalePriceUsd: z.number().finite().nullable().optional(),
  soldCountNumeric: z.number().finite().nullable().optional(),
  contributionMarginPct: z.number().finite().nullable().optional(),
  heatScore: z.number().finite().min(0).max(100).optional(),
  freshness: z.enum(["live", "cached", "stale", "unavailable"]).optional(),
  receiptIds: z.array(z.string()).optional(),
});

async function refreshListing(
  platform: "amazon" | "tiktok_shop" | "1688",
  query: string,
  listingId: string,
  maxCostUsd: number,
): Promise<{ listing: NormalizedListing | undefined; receipt: MonidReceipt }> {
  const spec = MONID_DATA_ENDPOINTS[platform];
  const inspect = await inspectEndpoint(spec.provider, spec.endpoint, platform);
  const payload = platform === "amazon"
    ? { keyword: query, location_name: "United States", language_name: "English (United States)" }
    : platform === "1688" ? { query, currency: "USD" } : { query, region: "US" };
  const result = await runMonidEndpoint({
    source: platform, provider: spec.provider, endpoint: spec.endpoint,
    inputWrapper: inspect.inputWrapper, payload, maxCostUsd, requiredFields: inspect.requiredFields, inputSchema: inspect.inputSchema,
    estimatedCostUsd: Math.max(inspect.estimatedCostUsd, spec.fallbackEstimatedCostUsd),
    billingModel: inspect.billingModel,
  });
  const normalize = platform === "amazon" ? normalizeAmazonPayload : platform === "1688" ? normalize1688Payload : normalizeTikTokShopPayload;
  const listings = result.ok ? normalize(result.data, { region: "US", capturedAt: result.receipt.capturedAt, freshness: "live", runId: result.receipt.runId }) : [];
  return { listing: listings.find((listing) => listing.id === listingId), receipt: result.receipt };
}

async function handlePOST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id: rawId } = await context.params;
  let id = (rawId ?? "").trim();
  try {
    id = decodeURIComponent(id).trim();
  } catch {
    // Keep raw id if percent-encoding is malformed
  }
  const existing = id ? await getWatchlistItem(id) : null;

  if (!existing) {
    return NextResponse.json(
      { error: `Watchlist item '${id}' not found.` },
      { status: 404 },
    );
  }

  let rawBody: unknown = {};
  try {
    const text = await req.text();
    if (text.trim()) {
      rawBody = JSON.parse(text);
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body for watchlist refresh." },
      { status: 400 },
    );
  }

  const parsed = RefreshBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid refresh parameters.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const receipts: MonidReceipt[] = [];
  let retailPriceUsd = data.retailPriceUsd ?? null;
  let wholesalePriceUsd = data.wholesalePriceUsd ?? null;
  let soldCountNumeric = data.soldCountNumeric ?? null;
  let contributionMarginPct = data.contributionMarginPct ?? null;
  let heatScore = data.heatScore ?? 0;
  let freshness: FreshnessState = data.freshness ?? "unavailable";
  const receiptIds = [...(data.receiptIds ?? [])];

  if (data.liveRefresh) {
    const retailId = existing.skuId.replace(/^arb_/, "");
    const supplierId = existing.wholesaleListingId;
    const retail = await refreshListing(existing.retailPlatform, existing.title || existing.niche, retailId, supplierId ? data.maxCostUsd / 2 : data.maxCostUsd);
    receipts.push(retail.receipt);
    retailPriceUsd = retail.listing?.unitPriceUsd ?? null;
    soldCountNumeric = retail.listing?.soldCountNumeric ?? null;
    wholesalePriceUsd = null;
    if (supplierId) {
      const supplier = await refreshListing("1688", existing.niche, supplierId, data.maxCostUsd / 2);
      receipts.push(supplier.receipt);
      wholesalePriceUsd = supplier.listing?.unitPriceUsd ?? null;
    }
    receiptIds.push(...receipts.map((receipt) => receipt.id));
    freshness = retailPriceUsd !== null || wholesalePriceUsd !== null ? "live" : "unavailable";
    // Previous margin and heat cannot be treated as freshly observed after a listing-only refresh.
    contributionMarginPct = existing.marginAssumptions && retailPriceUsd!==null && wholesalePriceUsd!==null ? calculateMargin({...existing.marginAssumptions,sellingPriceUsd:retailPriceUsd,supplierUnitCostUsd:wholesalePriceUsd,origins:{...existing.marginAssumptions.origins,sellingPriceUsd:"observed",supplierUnitCostUsd:"observed"}}).base.contributionMarginPct : null;
    heatScore = 0;
  }

  const newSnapshot: WatchlistSnapshot = {
    snapshotId: `snap_${crypto.randomUUID().slice(0, 8)}`,
    capturedAt: new Date().toISOString(),
    retailPriceUsd,
    wholesalePriceUsd,
    soldCountNumeric,
    contributionMarginPct,
    heatScore,
    freshness,
    receiptIds,
  };

  const updated = await appendSnapshot(id, newSnapshot);
  if (!updated) {
    return NextResponse.json(
      { error: `Failed to append snapshot to watchlist item '${id}'.` },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      item: updated,
      latestDelta: updated.latestDelta,
      receipts,
    },
    { status: 200 },
  );
}

export const POST = protectedApi(handlePOST, {route:"watchlist_refresh",requests:30,budget:body=>body.liveRefresh===true?requestBudget(body,0.05):0,receiptResponse:true});
