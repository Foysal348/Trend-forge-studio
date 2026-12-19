import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type {
  FreshnessState,
  WatchlistDelta,
  WatchlistItem,
  WatchlistSnapshot,
} from "@/types/trendforge";

const WATCHLIST_DIR = path.join(process.cwd(), "data");
const WATCHLIST_FILE = path.join(WATCHLIST_DIR, "watchlist.json");
let memoryStore: WatchlistFileShape | null = null;
let mutationQueue = Promise.resolve();

function mutate<T>(operation: () => Promise<T>): Promise<T> {
  const result = mutationQueue.then(operation);
  mutationQueue = result.then(() => undefined, () => undefined);
  return result;
}

interface WatchlistFileShape {
  version: 1;
  updatedAt: string;
  items: WatchlistItem[];
}

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded =
    Math.round((value + Math.sign(value) * Number.EPSILON) * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

function isComparableFreshness(freshness: FreshnessState): boolean {
  return freshness === "live" || freshness === "cached";
}

function diffOrNull(a: number | null, b: number | null): number | null {
  if (
    typeof a !== "number" ||
    typeof b !== "number" ||
    !Number.isFinite(a) ||
    !Number.isFinite(b)
  ) {
    return null;
  }
  return round2(b - a);
}

/**
 * Computes a before -> after delta between two dated snapshots.
 * NEVER masks missing, stale, or unavailable data as "no change".
 */
export function computeWatchlistDelta(
  prev: WatchlistSnapshot,
  next: WatchlistSnapshot,
): WatchlistDelta {
  const prevComparable = isComparableFreshness(prev.freshness);
  const nextComparable = isComparableFreshness(next.freshness);

  if (!prevComparable || !nextComparable) {
    const reasons: string[] = [];
    if (!prevComparable) reasons.push(`previous snapshot is ${prev.freshness}`);
    if (!nextComparable) reasons.push(`latest snapshot is ${next.freshness}`);

    return {
      retailPriceDeltaUsd: null,
      wholesalePriceDeltaUsd: null,
      marginDeltaPct: null,
      heatScoreDelta: null,
      fromCapturedAt: prev.capturedAt,
      toCapturedAt: next.capturedAt,
      summary: `Data not comparable (${reasons.join("; ")}). Do not treat as unchanged.`,
      hasComparableData: false,
    };
  }

  const retailPriceDeltaUsd = diffOrNull(
    prev.retailPriceUsd,
    next.retailPriceUsd,
  );
  const wholesalePriceDeltaUsd = diffOrNull(
    prev.wholesalePriceUsd,
    next.wholesalePriceUsd,
  );
  const marginDeltaPct = diffOrNull(
    prev.contributionMarginPct,
    next.contributionMarginPct,
  );
  const hasObservedHeat =
    Number.isFinite(prev.heatScore) &&
    Number.isFinite(next.heatScore) &&
    prev.heatScore > 0 && next.heatScore > 0;

  const heatScoreDelta = hasObservedHeat
    ? round2(next.heatScore - prev.heatScore)
    : null;

  const hasAnyMetric =
    retailPriceDeltaUsd !== null ||
    wholesalePriceDeltaUsd !== null ||
    marginDeltaPct !== null ||
    heatScoreDelta !== null;

  if (!hasAnyMetric) {
    return {
      retailPriceDeltaUsd: null,
      wholesalePriceDeltaUsd: null,
      marginDeltaPct: null,
      heatScoreDelta: null,
      fromCapturedAt: prev.capturedAt,
      toCapturedAt: next.capturedAt,
      summary:
        "Missing observed metrics in one or both snapshots; delta cannot be calculated.",
      hasComparableData: false,
    };
  }

  const parts: string[] = [];
  if (retailPriceDeltaUsd !== null && retailPriceDeltaUsd !== 0) {
    const sign = retailPriceDeltaUsd > 0 ? "+" : "-";
    parts.push(`Retail ${sign}$${Math.abs(retailPriceDeltaUsd).toFixed(2)}`);
  }
  if (wholesalePriceDeltaUsd !== null && wholesalePriceDeltaUsd !== 0) {
    const sign = wholesalePriceDeltaUsd > 0 ? "+" : "-";
    parts.push(
      `Wholesale ${sign}$${Math.abs(wholesalePriceDeltaUsd).toFixed(2)}`,
    );
  }
  if (marginDeltaPct !== null && marginDeltaPct !== 0) {
    const sign = marginDeltaPct > 0 ? "+" : "-";
    parts.push(`Margin ${sign}${Math.abs(marginDeltaPct).toFixed(1)}%`);
  }
  if (heatScoreDelta !== null && heatScoreDelta !== 0) {
    const sign = heatScoreDelta > 0 ? "+" : "-";
    parts.push(`Heat ${sign}${Math.abs(heatScoreDelta).toFixed(0)}`);
  }

  const summary =
    parts.length > 0
      ? parts.join(" · ")
      : "No observed change across comparable metrics.";

  return {
    retailPriceDeltaUsd,
    wholesalePriceDeltaUsd,
    marginDeltaPct,
    heatScoreDelta,
    fromCapturedAt: prev.capturedAt,
    toCapturedAt: next.capturedAt,
    summary,
    hasComparableData: true,
  };
}

async function readStore(): Promise<WatchlistFileShape> {
  if (memoryStore) return { ...memoryStore, items: [...memoryStore.items] };
  try {
    const raw = await fs.readFile(WATCHLIST_FILE, "utf-8");
    if (!raw.trim()) {
      return {
        version: 1,
        updatedAt: new Date().toISOString(),
        items: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<WatchlistFileShape> | null;
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.items)) {
      const validItems = parsed.items.filter(
        (entry): entry is WatchlistItem =>
          Boolean(
            entry &&
              typeof entry === "object" &&
              typeof (entry as WatchlistItem).id === "string" &&
              typeof (entry as WatchlistItem).skuId === "string",
          ),
      );
      return {
        version: 1,
        updatedAt:
          typeof parsed.updatedAt === "string"
            ? parsed.updatedAt
            : new Date().toISOString(),
        items: validItems,
      };
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== "ENOENT") {
      console.error("[watchlist/store] Failed to read watchlist.json", code ?? "invalid content");
    }
  }
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: [],
  };
}

async function writeStore(items: WatchlistItem[]): Promise<void> {
  const payload: WatchlistFileShape = {
    version: 1,
    updatedAt: new Date().toISOString(),
    items,
  };
  const tmpPath = `${WATCHLIST_FILE}.${crypto.randomUUID().slice(0, 8)}.tmp`;
  memoryStore = payload;
  try {
    await fs.mkdir(WATCHLIST_DIR, { recursive: true });
    await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), "utf-8");
    await fs.rename(tmpPath, WATCHLIST_FILE);
  } catch {
    await fs.unlink(tmpPath).catch(() => undefined);
    // Serverless deployments have read-only application files; retain process-local state.
  }
}

function hydrateItem(item: WatchlistItem): WatchlistItem {
  const snapshots = Array.isArray(item.snapshots) ? item.snapshots : [];
  const latestDelta =
    snapshots.length >= 2
      ? computeWatchlistDelta(
          snapshots[snapshots.length - 2],
          snapshots[snapshots.length - 1],
        )
      : null;

  return {
    ...item,
    snapshots,
    latestDelta,
  };
}

export async function listWatchlist(): Promise<WatchlistItem[]> {
  const store = await readStore();
  return store.items.map(hydrateItem);
}

export async function getWatchlistItem(
  id: string,
): Promise<WatchlistItem | null> {
  const items = await listWatchlist();
  return items.find((item) => item.id === id) ?? null;
}

async function addWatchlistItemInternal(
  item: WatchlistItem,
): Promise<WatchlistItem> {
  const store = await readStore();
  const hydrated = hydrateItem(item);
  const existingIdx = store.items.findIndex(
    (existing) => existing.id === hydrated.id || existing.skuId === hydrated.skuId,
  );

  if (existingIdx >= 0) {
    const existing = store.items[existingIdx];
    const seenSnapIds = new Set(existing.snapshots.map((s) => s.snapshotId));
    const uniqueNewSnapshots = hydrated.snapshots.filter(
      (s) => !seenSnapIds.has(s.snapshotId),
    );
    const mergedSnapshots = [...existing.snapshots, ...uniqueNewSnapshots];
    const updated = hydrateItem({
      ...existing,
      ...hydrated,
      id: existing.id,
      imageUrl: hydrated.imageUrl ?? existing.imageUrl,
      createdAt: existing.createdAt,
      snapshots: mergedSnapshots,
    });
    store.items[existingIdx] = updated;
    await writeStore(store.items);
    return updated;
  }

  store.items.unshift(hydrated);
  await writeStore(store.items);
  return hydrated;
}

async function removeWatchlistItemInternal(id: string): Promise<boolean> {
  const store = await readStore();
  const nextItems = store.items.filter((item) => item.id !== id);
  if (nextItems.length === store.items.length) {
    return false;
  }
  await writeStore(nextItems);
  return true;
}

async function appendSnapshotInternal(
  id: string,
  snapshot: WatchlistSnapshot,
): Promise<WatchlistItem | null> {
  const store = await readStore();
  const idx = store.items.findIndex((item) => item.id === id);
  if (idx < 0) return null;

  const current = store.items[idx];
  const updatedSnapshots = [...current.snapshots, snapshot];
  const updated = hydrateItem({
    ...current,
    snapshots: updatedSnapshots,
  });

  store.items[idx] = updated;
  await writeStore(store.items);
  return updated;
}

export function addWatchlistItem(item: WatchlistItem) { return mutate(() => addWatchlistItemInternal(item)); }
export function removeWatchlistItem(id: string) { return mutate(() => removeWatchlistItemInternal(id)); }
export function appendSnapshot(id: string, snapshot: WatchlistSnapshot) { return mutate(() => appendSnapshotInternal(id, snapshot)); }
