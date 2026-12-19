import { protectedApi } from "@/lib/security/api-access";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { MarginInputSchema } from "@/lib/margin/schema";
import { sanitizeHttpUrl } from "@/lib/safe-url.mjs";
import {
  addWatchlistItem,
  listWatchlist,
  removeWatchlistItem,
} from "@/lib/watchlist/store";
import type { WatchlistItem, WatchlistSnapshot } from "@/types/trendforge";

export const runtime = "nodejs";

const FreshnessSchema = z.enum(["live", "cached", "stale", "unavailable"]);
const MatchStatusSchema = z.enum([
  "MATCH_CONFIRMED",
  "MATCH_POSSIBLE",
  "NOT_COMPARABLE",
]);

const SnapshotInputSchema = z.object({
  snapshotId: z.string().min(1).optional(),
  capturedAt: z.string().min(1).optional(),
  retailPriceUsd: z.number().finite().nullable().default(null),
  wholesalePriceUsd: z.number().finite().nullable().default(null),
  soldCountNumeric: z.number().finite().nullable().default(null),
  contributionMarginPct: z.number().finite().nullable().default(null),
  heatScore: z.number().finite().min(0).max(100).default(0),
  freshness: FreshnessSchema.default("live"),
  receiptIds: z.array(z.string()).default([]),
});

const CreateWatchlistSchema = z.object({
  id: z.string().min(1).optional(),
  niche: z.string().trim().min(1),
  skuId: z.string().trim().min(1),
  wholesaleListingId: z.string().trim().min(1).optional(),
  marginAssumptions: MarginInputSchema.optional(),
  title: z.string().trim().min(1),
  retailPlatform: z.enum(["amazon", "tiktok_shop"]),
  matchStatus: MatchStatusSchema.default("MATCH_POSSIBLE"),
  imageUrl: z.string().url().refine((url) => /^https?:\/\//i.test(url)).optional(),
  createdAt: z.string().optional(),
  snapshots: z.array(SnapshotInputSchema).optional(),
  initialSnapshot: SnapshotInputSchema.optional(),
});

function normalizeSnapshot(
  raw: z.infer<typeof SnapshotInputSchema>,
): WatchlistSnapshot {
  return {
    snapshotId: raw.snapshotId ?? `snap_${crypto.randomUUID().slice(0, 8)}`,
    capturedAt: raw.capturedAt ?? new Date().toISOString(),
    retailPriceUsd: raw.retailPriceUsd,
    wholesalePriceUsd: raw.wholesalePriceUsd,
    soldCountNumeric: raw.soldCountNumeric,
    contributionMarginPct: raw.contributionMarginPct,
    heatScore: raw.heatScore,
    freshness: raw.freshness,
    receiptIds: raw.receiptIds,
  };
}

async function handleGET() {
  const items = await listWatchlist();
  return NextResponse.json({ items }, { status: 200 });
}

async function handlePOST(req: Request) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = CreateWatchlistSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid watchlist item payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const snapshots: WatchlistSnapshot[] = [];

  if (data.snapshots && data.snapshots.length > 0) {
    for (const snap of data.snapshots) {
      snapshots.push(normalizeSnapshot(snap));
    }
  } else if (data.initialSnapshot) {
    snapshots.push(normalizeSnapshot(data.initialSnapshot));
  }

  const newItem: WatchlistItem = {
    id: data.id ?? `wl_${crypto.randomUUID().slice(0, 10)}`,
    niche: data.niche,
    skuId: data.skuId,
    wholesaleListingId: data.wholesaleListingId,
    marginAssumptions: data.marginAssumptions,
    title: data.title,
    retailPlatform: data.retailPlatform,
    matchStatus: data.matchStatus,
    imageUrl: sanitizeHttpUrl(data.imageUrl),
    createdAt: data.createdAt ?? new Date().toISOString(),
    snapshots,
    latestDelta: null,
  };

  const saved = await addWatchlistItem(newItem);
  return NextResponse.json({ item: saved }, { status: 201 });
}

async function handleDELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  let id = searchParams.get("id")?.trim() ?? "";

  if (!id) {
    try {
      const body = (await req.json()) as { id?: string };
      if (typeof body?.id === "string") {
        id = body.id.trim();
      }
    } catch {
      // No JSON body provided
    }
  }

  if (!id) {
    return NextResponse.json(
      { error: "Missing watchlist item id (?id=...)." },
      { status: 400 },
    );
  }

  const removed = await removeWatchlistItem(id);
  if (!removed) {
    return NextResponse.json(
      { error: `Watchlist item '${id}' not found.` },
      { status: 404 },
    );
  }

  return NextResponse.json({ deleted: true, id }, { status: 200 });
}

export const GET = protectedApi(handleGET, {route:"watchlist_read",requests:120});

export const POST = protectedApi(handlePOST, {route:"watchlist_add",requests:60});

export const DELETE = protectedApi(handleDELETE, {route:"watchlist_delete",requests:60});
