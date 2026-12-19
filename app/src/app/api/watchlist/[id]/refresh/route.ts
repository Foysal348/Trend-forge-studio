import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { appendSnapshot, getWatchlistItem } from "@/lib/watchlist/store";
import type {
  FreshnessState,
  MonidReceipt,
  WatchlistSnapshot,
} from "@/types/trendforge";

export const runtime = "nodejs";

const MONID_BASE_URL = "https://api.monid.ai";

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

function parsePriceNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) return val;
  if (typeof val === "string") {
    const match = val.match(/(\d[\d,]*(?:\.\d+)?)/);
    if (!match) return null;
    const num = Number.parseFloat(match[1].replace(/,/g, ""));
    if (Number.isFinite(num) && num > 0) return num;
  }
  if (val && typeof val === "object") {
    const rec = val as Record<string, unknown>;
    if ("value" in rec) return parsePriceNumber(rec.value);
    if ("amount" in rec) return parsePriceNumber(rec.amount);
    if ("sale_price" in rec) return parsePriceNumber(rec.sale_price);
    if ("price" in rec) return parsePriceNumber(rec.price);
  }
  return null;
}

function parseSoldNumeric(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val) && val >= 0) return val;
  if (typeof val === "string") {
    const match = val.match(/(\d[\d,]*(?:\.\d+)?)\s*([kKmM])?/);
    if (!match) return null;
    const base = Number.parseFloat(match[1].replace(/,/g, ""));
    if (!Number.isFinite(base)) return null;
    const mult =
      match[2]?.toLowerCase() === "k"
        ? 1000
        : match[2]?.toLowerCase() === "m"
          ? 1_000_000
          : 1;
    return Math.round(base * mult);
  }
  return null;
}

function extractCost(payload: Record<string, unknown>): number {
  const candidates = [
    payload.actualCost,
    payload.cost,
    payload.settledCost,
    (payload.billing as Record<string, unknown> | undefined)?.actualCost,
    (payload.billing as Record<string, unknown> | undefined)?.amount,
  ];
  for (const c of candidates) {
    if (typeof c === "number" && Number.isFinite(c)) return c;
    if (c && typeof c === "object" && "value" in c) {
      const v = Number((c as Record<string, unknown>).value);
      if (Number.isFinite(v)) return v;
    }
  }
  return 0;
}

async function runMonidRefresh(params: {
  query: string;
  platform: "amazon" | "tiktok_shop";
  maxCostUsd: number;
}): Promise<{
  retailPriceUsd: number | null;
  soldCountNumeric: number | null;
  freshness: FreshnessState;
  receipt: MonidReceipt;
}> {
  const apiKey = process.env.MONID_API_KEY;
  const startedAt = Date.now();
  const capturedAt = new Date().toISOString();

  const isTikTok = params.platform === "tiktok_shop";
  const provider = isTikTok ? "scrapecreators" : "dataforseo";
  const endpoint = isTikTok ? "/tiktok-shop/search" : "/amazon/products";
  const estimatedCostUsd = isTikTok ? 0.002 : 0.004;

  if (!apiKey) {
    return {
      retailPriceUsd: null,
      soldCountNumeric: null,
      freshness: "unavailable",
      receipt: {
        id: `rcpt_${crypto.randomUUID().slice(0, 8)}`,
        runId: "unavailable_no_key",
        source: params.platform,
        provider,
        endpoint,
        status: "FAILED",
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel: "PER_CALL",
        currency: "USD",
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt,
        errorMessage: "MONID_API_KEY is not configured on the server.",
        zeroBilledOnError: true,
      },
    };
  }

  const input = isTikTok
    ? { queryParams: { query: params.query, region: "US" } }
    : {
        body: {
          keyword: params.query,
          location_name: "United States",
          language_name: "English (United States)",
        },
      };

  try {
    const res = await fetch(`${MONID_BASE_URL}/v1/run`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        provider,
        endpoint,
        input,
        maxCost: params.maxCostUsd,
      }),
      signal: AbortSignal.timeout(45_000),
    });

    const elapsedMs = Date.now() - startedAt;
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const runId =
      typeof json.runId === "string"
        ? json.runId
        : typeof json.id === "string"
          ? json.id
          : `run_${crypto.randomUUID().slice(0, 8)}`;

    const providerResponse =
      (json.providerResponse as Record<string, unknown> | undefined) ?? {};
    const providerHttpStatus =
      typeof providerResponse.httpStatus === "number"
        ? providerResponse.httpStatus
        : res.status;

    if (!res.ok || (providerHttpStatus && providerHttpStatus >= 400)) {
      return {
        retailPriceUsd: null,
        soldCountNumeric: null,
        freshness: "unavailable",
        receipt: {
          id: `rcpt_${crypto.randomUUID().slice(0, 8)}`,
          runId,
          source: params.platform,
          provider,
          endpoint,
          status: res.status === 402 ? "BLOCKED" : "PROVIDER_ERROR",
          providerHttpStatus,
          estimatedCostUsd,
          actualCostUsd: extractCost(json),
          billingModel: "PER_CALL",
          currency: "USD",
          elapsedMs,
          itemCount: 0,
          cached: false,
          capturedAt,
          errorMessage:
            typeof json.error === "string"
              ? json.error
              : `Monid refresh returned HTTP ${res.status}`,
          zeroBilledOnError: extractCost(json) === 0,
        },
      };
    }

    // Extract first valid product price & sold count from provider data
    const rawData =
      providerResponse.body ??
      providerResponse.data ??
      json.output ??
      json.result ??
      json.data;

    let items: Record<string, unknown>[] = [];
    if (Array.isArray(rawData)) {
      items = rawData as Record<string, unknown>[];
    } else if (rawData && typeof rawData === "object") {
      const rec = rawData as Record<string, unknown>;
      const nested =
        rec.products ??
        rec.items ??
        rec.results ??
        rec.data ??
        (Array.isArray(rec.tasks)
          ? (rec.tasks[0] as Record<string, unknown> | undefined)?.result
          : undefined);
      if (Array.isArray(nested)) {
        const first = nested[0] as Record<string, unknown> | undefined;
        if (first && Array.isArray(first.items)) {
          items = first.items as Record<string, unknown>[];
        } else {
          items = nested as Record<string, unknown>[];
        }
      }
    }

    let retailPriceUsd: number | null = null;
    let soldCountNumeric: number | null = null;

    for (const entry of items.slice(0, 5)) {
      if (retailPriceUsd === null) {
        retailPriceUsd =
          parsePriceNumber(entry.price_info) ??
          parsePriceNumber(entry.price) ??
          parsePriceNumber(entry.price_from);
      }
      if (soldCountNumeric === null) {
        soldCountNumeric =
          parseSoldNumeric(entry.sold_info) ??
          parseSoldNumeric(entry.bought_past_month) ??
          parseSoldNumeric(entry.sold_count);
      }
      if (retailPriceUsd !== null && soldCountNumeric !== null) break;
    }

    return {
      retailPriceUsd,
      soldCountNumeric,
      freshness: retailPriceUsd !== null ? "live" : "unavailable",
      receipt: {
        id: `rcpt_${crypto.randomUUID().slice(0, 8)}`,
        runId,
        source: params.platform,
        provider,
        endpoint,
        status: "COMPLETED",
        providerHttpStatus,
        estimatedCostUsd,
        actualCostUsd: extractCost(json),
        billingModel: "PER_CALL",
        currency: "USD",
        elapsedMs,
        itemCount: items.length,
        cached: false,
        capturedAt,
      },
    };
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      retailPriceUsd: null,
      soldCountNumeric: null,
      freshness: "unavailable",
      receipt: {
        id: `rcpt_${crypto.randomUUID().slice(0, 8)}`,
        runId: `err_${crypto.randomUUID().slice(0, 8)}`,
        source: params.platform,
        provider,
        endpoint,
        status: isTimeout ? "TIMEOUT" : "FAILED",
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel: "PER_CALL",
        currency: "USD",
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt,
        errorMessage:
          err instanceof Error ? err.message : "Live refresh request failed",
        zeroBilledOnError: true,
      },
    };
  }
}

export async function POST(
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
  const prevSnap = existing.snapshots.at(-1);
  const receipts: MonidReceipt[] = [];

  let retailPriceUsd: number | null =
    data.retailPriceUsd !== undefined ? data.retailPriceUsd : null;
  let wholesalePriceUsd: number | null =
    data.wholesalePriceUsd !== undefined
      ? data.wholesalePriceUsd
      : (prevSnap?.wholesalePriceUsd ?? null);
  let soldCountNumeric: number | null =
    data.soldCountNumeric !== undefined ? data.soldCountNumeric : null;
  let contributionMarginPct: number | null =
    data.contributionMarginPct !== undefined
      ? data.contributionMarginPct
      : (prevSnap?.contributionMarginPct ?? null);
  let heatScore: number =
    data.heatScore !== undefined ? data.heatScore : (prevSnap?.heatScore ?? 0);
  let freshness: FreshnessState = data.freshness ?? "live";
  const receiptIds: string[] = [...(data.receiptIds ?? [])];

  if (data.liveRefresh) {
    const live = await runMonidRefresh({
      query: existing.title || existing.niche,
      platform: existing.retailPlatform,
      maxCostUsd: data.maxCostUsd,
    });
    receipts.push(live.receipt);
    receiptIds.push(live.receipt.id);
    retailPriceUsd = live.retailPriceUsd;
    soldCountNumeric = live.soldCountNumeric;
    freshness = live.freshness;

    // If live refresh failed, never carry over stale prices pretending they are fresh
    if (live.freshness === "unavailable") {
      wholesalePriceUsd = null;
      contributionMarginPct = null;
    } else if (
      data.contributionMarginPct === undefined &&
      prevSnap?.retailPriceUsd !== null &&
      prevSnap?.retailPriceUsd !== undefined &&
      retailPriceUsd !== null &&
      Math.abs(retailPriceUsd - prevSnap.retailPriceUsd) > 0.005
    ) {
      // Retail price changed on live refresh; don't carry over stale margin calculated at old price
      contributionMarginPct = null;
    }
  } else if (
    data.retailPriceUsd === undefined &&
    data.wholesalePriceUsd === undefined &&
    data.contributionMarginPct === undefined &&
    data.heatScore === undefined &&
    data.freshness === undefined
  ) {
    // No live metrics provided and liveRefresh was false -> mark unavailable honestly
    freshness = "unavailable";
    retailPriceUsd = null;
    wholesalePriceUsd = null;
    contributionMarginPct = null;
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
