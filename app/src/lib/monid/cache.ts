import { createHash, randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type {
  FreshnessState,
  MonidBillingModel,
  MonidReceipt,
  MonidRunStatus,
  SourcePlatform,
} from "@/types/trendforge";

export interface CacheKeyParts {
  provider: string;
  endpoint: string;
  query: string;
  region?: string;
  currency?: string;
}

export interface CacheEntry<T = unknown> {
  key: string;
  capturedAt: string;
  ttlSec: number;
  payload: T;
  receipt?: MonidReceipt;
}

export interface CacheLookupResult<T = unknown> {
  entry: CacheEntry<T>;
  ageSec: number;
  freshness: Extract<FreshnessState, "cached" | "stale">;
}

export interface PersistedRunRecord {
  runId: string;
  source: SourcePlatform | "minimax" | "elevenlabs" | "heygen";
  provider: string;
  endpoint: string;
  status: MonidRunStatus;
  estimatedCostUsd: number;
  actualCostUsd: number;
  billingModel: MonidBillingModel;
  currency: string;
  createdAt: string;
  updatedAt: string;
  providerHttpStatus?: number | null;
  requestId?: string;
  errorMessage?: string;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
let runsMemoryCache: Record<string, PersistedRunRecord> | null = null;
let runsLoadPromise: Promise<Record<string, PersistedRunRecord>> | null = null;
let runsWriteQueue: Promise<void> = Promise.resolve();

async function writeFileAtomic(filePath: string, content: string): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`;
  try {
    await fs.writeFile(tmpPath, content, "utf8");
    await fs.rename(tmpPath, filePath);
  } catch (error) {
    await fs.unlink(tmpPath).catch(() => {});
    throw error;
  }
}

function getDataRootDir(): string {
  return path.join(process.cwd(), "data");
}

function getCacheDir(): string {
  return path.join(getDataRootDir(), "cache");
}

function getRunsFilePath(): string {
  return path.join(getDataRootDir(), "runs.json");
}

export function normalizeQueryKey(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

export function buildCompositeCacheKey(parts: CacheKeyParts): string {
  const provider = parts.provider.trim().toLowerCase();
  const endpoint = parts.endpoint.trim().toLowerCase();
  const normalizedQuery = normalizeQueryKey(parts.query);
  const region = (parts.region ?? "US").trim().toUpperCase();
  const currency = (parts.currency ?? "USD").trim().toUpperCase();
  return `${provider}|${endpoint}|${normalizedQuery}|${region}|${currency}`;
}

export function sanitizeCacheFilenameSegment(segment: string): string {
  return segment.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").slice(0, 120);
}

function getCacheFilePath(key: string): string {
  const hash = createHash("sha256").update(key).digest("hex");
  return path.join(getCacheDir(), `${sanitizeCacheFilenameSegment(hash)}.json`);
}

function computeCacheFreshness(
  capturedAt: string,
  ttlSec: number
): { ageSec: number; freshness: Extract<FreshnessState, "cached" | "stale"> } {
  const capturedMs = Date.parse(capturedAt);
  const nowMs = Date.now();
  const ageSec = Number.isFinite(capturedMs)
    ? Math.max(0, Math.floor((nowMs - capturedMs) / 1000))
    : ttlSec + 1;
  const freshness = ageSec <= ttlSec ? "cached" : "stale";
  return { ageSec, freshness };
}

export async function getCacheEntry<T = unknown>(
  key: string
): Promise<CacheLookupResult<T> | null> {
  const memHit = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (memHit) {
    const { ageSec, freshness } = computeCacheFreshness(
      memHit.capturedAt,
      memHit.ttlSec
    );
    return { entry: memHit, ageSec, freshness };
  }

  const filePath = getCacheFilePath(key);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed) ||
      typeof parsed.capturedAt !== "string"
    ) {
      return null;
    }
    memoryCache.set(key, parsed as CacheEntry<unknown>);
    const { ageSec, freshness } = computeCacheFreshness(
      parsed.capturedAt,
      typeof parsed.ttlSec === "number" ? parsed.ttlSec : 1800
    );
    return { entry: parsed, ageSec, freshness };
  } catch {
    return null;
  }
}

export async function setCacheEntry<T = unknown>(
  key: string,
  payload: T,
  ttlSec = 1800,
  receipt?: MonidReceipt
): Promise<CacheEntry<T>> {
  const entry: CacheEntry<T> = {
    key,
    capturedAt: new Date().toISOString(),
    ttlSec,
    payload,
    receipt,
  };

  memoryCache.set(key, entry as CacheEntry<unknown>);

  try {
    const filePath = getCacheFilePath(key);
    await writeFileAtomic(filePath, JSON.stringify(entry, null, 2));
  } catch {
    // Non-fatal: in-memory cache still holds the entry
  }

  return entry;
}

async function readRunsStore(): Promise<Record<string, PersistedRunRecord>> {
  if (runsMemoryCache) {
    return runsMemoryCache;
  }
  if (!runsLoadPromise) {
    runsLoadPromise = (async () => {
      try {
        const raw = await fs.readFile(getRunsFilePath(), "utf8");
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          runsMemoryCache = Object.assign(Object.create(null), parsed) as Record<string, PersistedRunRecord>;
          return runsMemoryCache;
        }
      } catch {
        // File does not exist yet or is corrupted/unreadable
      }
      runsMemoryCache = Object.create(null) as Record<string, PersistedRunRecord>;
      return runsMemoryCache;
    })();
  }
  return runsLoadPromise;
}

async function writeRunsStore(
  store: Record<string, PersistedRunRecord>
): Promise<void> {
  runsMemoryCache = store;
  const serialized = JSON.stringify(store, null, 2);
  runsWriteQueue = runsWriteQueue
    .catch(() => {})
    .then(async () => {
      try {
        await writeFileAtomic(getRunsFilePath(), serialized);
      } catch {
        // Non-fatal persistence failure
      }
    });
  await runsWriteQueue;
}

export async function persistRunRecord(
  record: PersistedRunRecord
): Promise<PersistedRunRecord> {
  const store = await readRunsStore();
  store[record.runId] = record;
  await writeRunsStore(store);
  return record;
}

export async function getRunRecord(
  runId: string
): Promise<PersistedRunRecord | null> {
  const store = await readRunsStore();
  return Object.hasOwn(store, runId) ? store[runId] : null;
}

export async function updateRunRecord(
  runId: string,
  patch: Partial<PersistedRunRecord>
): Promise<PersistedRunRecord | null> {
  const store = await readRunsStore();
  const existing = Object.hasOwn(store, runId) ? store[runId] : undefined;
  if (!existing) {
    return null;
  }
  const updated: PersistedRunRecord = {
    ...existing,
    ...patch,
    runId: existing.runId,
    updatedAt: new Date().toISOString(),
  };
  store[runId] = updated;
  await writeRunsStore(store);
  return updated;
}

export async function listRunRecords(): Promise<PersistedRunRecord[]> {
  const store = await readRunsStore();
  return Object.values(store).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}
