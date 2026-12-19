// Server-side IP Rate Limit & Global Daily Spend Cap Guard
// Protects hosted/public deployments from anonymous wallet drain without blocking normal demos.

export interface GuardDecision {
  allowed: boolean;
  status: number;
  retryAfterSec?: number;
  reason?: string;
}

interface Bucket {
  timestamps: number[];
}

const ipBuckets = new Map<string, Bucket>();
let dailySpendDate = new Date().toISOString().slice(0, 10);
let dailySpendUsd = 0;

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function resetDailySpendIfNeeded(): void {
  const today = getUtcDateKey();
  if (today !== dailySpendDate) {
    dailySpendDate = today;
    dailySpendUsd = 0;
  }
}

export function extractClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

function isLocalhostIp(ip: string): boolean {
  return (
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip === "::ffff:127.0.0.1" ||
    ip === "localhost"
  );
}

export function getGlobalDailySpendCapUsd(): number {
  const raw = Number(process.env.PUBLIC_DAILY_SPEND_CAP_USD);
  return Number.isFinite(raw) && raw > 0 ? raw : 1.5;
}

export function recordGlobalSpend(amountUsd: number): void {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return;
  resetDailySpendIfNeeded();
  dailySpendUsd = Number((dailySpendUsd + amountUsd).toFixed(6));
}

export function getDailySpendSnapshot(): {
  date: string;
  spentUsd: number;
  capUsd: number;
} {
  resetDailySpendIfNeeded();
  return {
    date: dailySpendDate,
    spentUsd: dailySpendUsd,
    capUsd: getGlobalDailySpendCapUsd(),
  };
}

export function checkPublicSpendGuard(params: {
  ip: string;
  routeKey: string;
  maxPerWindow: number;
  windowMs?: number;
  estimatedSpendUsd?: number;
  bypassLocalhost?: boolean;
}): GuardDecision {
  const {
    ip,
    routeKey,
    maxPerWindow,
    windowMs = 60 * 60 * 1000,
    estimatedSpendUsd = 0,
    bypassLocalhost = true,
  } = params;

  resetDailySpendIfNeeded();

  // Check global daily spend cap first (applies to everyone when spend > 0)
  const dailyCap = getGlobalDailySpendCapUsd();
  if (
    estimatedSpendUsd > 0 &&
    dailySpendUsd + estimatedSpendUsd > dailyCap
  ) {
    return {
      allowed: false,
      status: 429,
      retryAfterSec: 3600,
      reason: `Global daily demo spend cap ($${dailyCap.toFixed(2)}) reached ($${dailySpendUsd.toFixed(4)} spent today). Cached reads remain available.`,
    };
  }

  // Bypass per-IP throttling for local dev demos unless explicitly tested
  if (bypassLocalhost && isLocalhostIp(ip)) {
    return { allowed: true, status: 200 };
  }

  const now = Date.now();
  const bucketKey = `${routeKey}:${ip}`;
  const bucket = ipBuckets.get(bucketKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (bucket.timestamps.length >= maxPerWindow) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    ipBuckets.set(bucketKey, bucket);
    return {
      allowed: false,
      status: 429,
      retryAfterSec,
      reason: `Rate limit reached (${maxPerWindow} requests/hour per IP). Try again in ${Math.ceil(retryAfterSec / 60)} min or use cached results.`,
    };
  }

  bucket.timestamps.push(now);
  ipBuckets.set(bucketKey, bucket);
  return { allowed: true, status: 200 };
}

export function resetGuardStateForTests(): void {
  ipBuckets.clear();
  dailySpendDate = getUtcDateKey();
  dailySpendUsd = 0;
}
