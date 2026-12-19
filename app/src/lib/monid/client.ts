import { validateProviderFields } from "./schema.mjs";
import { createHash, randomUUID } from "crypto";
import type {
  MonidBillingModel,
  MonidHealthStatus,
  MonidPreflightItem,
  MonidReceipt,
  MonidRunStatus,
  SourcePlatform,
  WalletBalance,
} from "@/types/trendforge";
import {
  getRunRecord,
  persistRunRecord,
  updateRunRecord,
} from "@/lib/monid/cache";

const MONID_BASE_URL = "https://api.monid.ai";

export interface EndpointSpec {
  source: MonidPreflightItem["source"];
  provider: string;
  endpoint: string;
  defaultWrapper: "queryParams" | "body";
  defaultRequiredFields: string[];
  fallbackEstimatedCostUsd: number;
  fallbackBillingModel: MonidBillingModel;
}

export const MONID_DATA_ENDPOINTS: Record<SourcePlatform, EndpointSpec> = {
  tiktok_shop: {
    source: "tiktok_shop",
    provider: "scrapecreators",
    endpoint: "/tiktok-shop/search",
    defaultWrapper: "queryParams",
    defaultRequiredFields: ["query"],
    fallbackEstimatedCostUsd: 0.00188,
    fallbackBillingModel: "PER_CALL",
  },
  amazon: {
    source: "amazon",
    provider: "dataforseo",
    endpoint: "/amazon/products",
    defaultWrapper: "body",
    defaultRequiredFields: ["keyword", "location_name", "language_name"],
    fallbackEstimatedCostUsd: 0.0033,
    fallbackBillingModel: "PER_CALL",
  },
  "1688": {
    source: "1688",
    provider: "mrscraper",
    endpoint: "/1688/category",
    defaultWrapper: "body",
    defaultRequiredFields: ["query"],
    fallbackEstimatedCostUsd: 0.001,
    fallbackBillingModel: "PER_CALL",
  },
  reddit: {
    source: "reddit",
    provider: "sft",
    endpoint: "/free/reddit/search",
    defaultWrapper: "body",
    defaultRequiredFields: ["query"],
    fallbackEstimatedCostUsd: 0,
    fallbackBillingModel: "FREE",
  },
};

export const MONID_MEDIA_ENDPOINTS: Record<
  "minimax" | "elevenlabs" | "heygen",
  EndpointSpec
> = {
  minimax: {
    source: "minimax",
    provider: "minimax",
    endpoint: "/v1/image_generation",
    defaultWrapper: "body",
    defaultRequiredFields: ["prompt"],
    fallbackEstimatedCostUsd: 0.02,
    fallbackBillingModel: "PER_CALL",
  },
  elevenlabs: {
    source: "elevenlabs",
    provider: "elevenlabs",
    endpoint: "/text-to-speech",
    defaultWrapper: "body",
    defaultRequiredFields: ["text"],
    fallbackEstimatedCostUsd: 0.03,
    fallbackBillingModel: "PER_TOKEN",
  },
  heygen: {
    source: "heygen",
    provider: "heygen",
    endpoint: "/v1/video/heygen-video-1-t2v",
    defaultWrapper: "body",
    defaultRequiredFields: ["prompt", "resolution"],
    fallbackEstimatedCostUsd: 0.10,
    fallbackBillingModel: "PER_SECOND",
  },
};

const ALL_ENDPOINTS: EndpointSpec[] = [
  ...Object.values(MONID_DATA_ENDPOINTS),
  ...Object.values(MONID_MEDIA_ENDPOINTS),
];

const WHITELIST_KEYS = new Set<string>(
  ALL_ENDPOINTS.map(
    (item) => `${item.provider.toLowerCase()}:${item.endpoint.toLowerCase()}`
  )
);

export function isEndpointWhitelisted(
  provider: string,
  endpoint: string
): boolean {
  return WHITELIST_KEYS.has(
    `${provider.trim().toLowerCase()}:${endpoint.trim().toLowerCase()}`
  );
}

import { redactSecretText, redactUpstreamPayload } from "../safe-url.mjs";
export { sanitizeHttpUrl } from "../safe-url.mjs";

export function coerceScalarQueryParams(
  payload: Record<string, unknown>
): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (typeof value === "string" || typeof value === "boolean") {
      result[key] = value;
    } else if (typeof value === "number") {
      if (Number.isFinite(value)) {
        result[key] = value;
      }
    } else if (Array.isArray(value)) {
      const scalars = value
        .filter(
          (item) =>
            typeof item === "string" ||
            typeof item === "boolean" ||
            (typeof item === "number" && Number.isFinite(item))
        )
        .map((item) => String(item));
      if (scalars.length > 0) {
        result[key] = scalars.join(",");
      }
    } else if (typeof value === "object") {
      try {
        result[key] = JSON.stringify(value);
      } catch {
        result[key] = String(value);
      }
    } else {
      result[key] = String(value);
    }
  }
  return result;
}

function safeFiniteCost(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value;
  }
  return Number.isFinite(fallback) && fallback >= 0 ? fallback : 0;
}

let lastReceiptHash = "genesis";

export function attachAuditReceiptHash(receipt: MonidReceipt): MonidReceipt {
  const previousReceiptHash = receipt.previousReceiptHash ?? lastReceiptHash;
  const estimatedCostUsd = safeFiniteCost(receipt.estimatedCostUsd, 0);
  const actualCostUsd = safeFiniteCost(receipt.actualCostUsd, 0);
  const payload = JSON.stringify({
    runId: receipt.runId,
    provider: receipt.provider,
    endpoint: receipt.endpoint,
    status: receipt.status,
    estimatedCostUsd,
    actualCostUsd,
    capturedAt: receipt.capturedAt,
    previousReceiptHash,
  });
  const envelopeHash = createHash("sha256").update(payload).digest("hex");
  lastReceiptHash = envelopeHash;
  return {
    ...receipt,
    estimatedCostUsd,
    actualCostUsd,
    previousReceiptHash,
    envelopeHash,
  };
}

function classifyMonidErrorCategory(params: {
  status: MonidRunStatus;
  errorMessage?: string;
  providerHttpStatus?: number | null;
  isNetworkError?: boolean;
}): MonidReceipt["errorCategory"] {
  const { status, errorMessage, providerHttpStatus, isNetworkError } = params;
  if (
    status === "COMPLETED" ||
    status === "CREATED" ||
    status === "RUNNING" ||
    status === "CACHED"
  ) {
    return undefined;
  }
  if (status === "BLOCKED") {
    return "budget_blocked";
  }
  if (isNetworkError) {
    return "network";
  }
  const msg = (errorMessage ?? "").toLowerCase();
  if (
    msg.includes("[invalid_input]") ||
    msg.includes("invalid_input") ||
    msg.includes("schema") ||
    msg.includes("validation") ||
    msg.includes("required field") ||
    msg.includes("queryparams")
  ) {
    return "schema_validation";
  }
  if (
    status === "PROVIDER_ERROR" ||
    (typeof providerHttpStatus === "number" && providerHttpStatus >= 400)
  ) {
    return "provider_error";
  }
  if (
    msg.includes("network") ||
    msg.includes("timed out") ||
    msg.includes("timeout") ||
    msg.includes("abort") ||
    msg.includes("econn") ||
    msg.includes("fetch failed")
  ) {
    return "network";
  }
  return "downstream_engine";
}

function finalizeReceipt(
  receipt: MonidReceipt,
  opts?: { isNetworkError?: boolean }
): MonidReceipt {
  const estimatedCostUsd = safeFiniteCost(receipt.estimatedCostUsd, 0);
  const actualCostUsd = safeFiniteCost(receipt.actualCostUsd, 0);
  const reconciliationStatus =
    receipt.reconciliationStatus ??
    (receipt.zeroBilledOnError
      ? "zero_on_error"
      : receipt.status === "COMPLETED" || receipt.status === "CACHED"
        ? "settled"
        : "unreconciled");
  const errorCategory =
    receipt.errorCategory ??
    classifyMonidErrorCategory({
      status: receipt.status,
      errorMessage: receipt.errorMessage,
      providerHttpStatus: receipt.providerHttpStatus,
      isNetworkError: opts?.isNetworkError,
    });

  return attachAuditReceiptHash({
    ...receipt,
    estimatedCostUsd,
    actualCostUsd,
    reconciliationStatus,
    ...(errorCategory ? { errorCategory } : {}),
  });
}

function hasUnreconciledStatusMarker(raw: Record<string, unknown>): boolean {
  const billing = toRecord(raw.billing);
  const candidates = [
    raw.status,
    raw.billingStatus,
    raw.settlementStatus,
    raw.reconciliationStatus,
    billing.status,
    billing.settlementStatus,
    billing.reconciliationStatus,
  ];
  return candidates.some((val) => {
    if (typeof val !== "string") return false;
    const upper = val.trim().toUpperCase();
    return (
      upper === "STOPPED_UNSETTLED" ||
      upper === "UNRESOLVED" ||
      upper === "UNSETTLED" ||
      upper === "PENDING_SETTLEMENT"
    );
  });
}

function parseNumericString(raw: string): number {
  const cleaned = raw.replace(/,/g, "");
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return 0;
  const parsed = Number.parseFloat(match[0]);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parsePriceAmount(
  raw: unknown,
  depth = 0
): {
  amount: number;
  currency: string;
} {
  if (depth > 5) {
    return { amount: 0, currency: "USD" };
  }
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return { amount: raw, currency: "USD" };
  }
  if (typeof raw === "string") {
    return {
      amount: parseNumericString(raw),
      currency: "USD",
    };
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    const outerCurrency =
      typeof obj.currency === "string" && obj.currency.trim()
        ? obj.currency.trim().toUpperCase()
        : undefined;
    const candidate = obj.value ?? obj.amount ?? obj.usd ?? obj.price;
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return { amount: candidate, currency: outerCurrency ?? "USD" };
    }
    if (typeof candidate === "string") {
      return {
        amount: parseNumericString(candidate),
        currency: outerCurrency ?? "USD",
      };
    }
    if (candidate && typeof candidate === "object") {
      const nested = parsePriceAmount(candidate, depth + 1);
      const innerCurrency =
        typeof (candidate as Record<string, unknown>).currency === "string"
          ? nested.currency
          : undefined;
      return {
        amount: Number.isFinite(nested.amount) ? nested.amount : 0,
        currency: innerCurrency ?? outerCurrency ?? "USD",
      };
    }
  }
  return { amount: 0, currency: "USD" };
}

function normalizeBillingModel(raw: unknown): MonidBillingModel {
  if (typeof raw !== "string") {
    return "UNKNOWN";
  }
  const upper = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (
    upper === "PER_CALL" ||
    upper === "PER_RESULT" ||
    upper === "PER_TOKEN" ||
    upper === "PER_SECOND" ||
    upper === "FREE"
  ) {
    return upper;
  }
  if (upper.includes("FREE")) return "FREE";
  if (upper.includes("CALL") || upper.includes("REQUEST")) return "PER_CALL";
  if (upper.includes("RESULT") || upper.includes("ITEM")) return "PER_RESULT";
  if (upper.includes("TOKEN") || upper.includes("CHAR")) return "PER_TOKEN";
  if (upper.includes("SEC")) return "PER_SECOND";
  return "UNKNOWN";
}

function normalizeHealthStatus(raw: unknown): MonidHealthStatus {
  if (typeof raw !== "string") {
    return "unknown";
  }
  const lower = raw.trim().toLowerCase();
  if (lower === "healthy" || lower === "ok" || lower === "up") return "healthy";
  if (lower === "stable") return "stable";
  if (lower === "degraded" || lower === "slow" || lower === "unhealthy") {
    return "degraded";
  }
  return "unknown";
}

function getMonidApiKey(): string | null {
  const key = process.env.MONID_API_KEY;
  if (!key || !key.trim()) {
    return null;
  }
  return key.trim();
}

function getAuthHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
}

function redactSecrets(text?: string | null): string | undefined {
  if (!text) return undefined;
  return redactSecretText(text, [getMonidApiKey() ?? undefined, process.env.THESYS_API_KEY]);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function parseJsonResponse(res: Response): Promise<{
  okJson: boolean;
  raw: Record<string, unknown>;
}> {
  try {
    const text = await res.text();
    if (!text.trim()) {
      return { okJson: false, raw: {} };
    }
    const parsed = JSON.parse(text) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { okJson: true, raw: parsed as Record<string, unknown> };
    }
    return { okJson: true, raw: { data: parsed } };
  } catch {
    return { okJson: false, raw: {} };
  }
}

function toRecord(val: unknown): Record<string, unknown> {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  return {};
}

function extractRequiredFields(schemaNode: unknown): string[] {
  const obj = toRecord(schemaNode);
  if (Array.isArray(obj.required)) {
    return obj.required.filter((f): f is string => typeof f === "string");
  }
  const props = toRecord(obj.properties);
  const propKeys = Object.keys(props);
  if (propKeys.length > 0) {
    return propKeys;
  }
  return [];
}

function hasSchemaFields(schemaNode: unknown): boolean {
  const obj = toRecord(schemaNode);
  if (Object.keys(obj).length === 0) return false;
  const props = toRecord(obj.properties);
  if (Object.keys(props).length > 0) return true;
  if (Array.isArray(obj.required) && obj.required.length > 0) return true;
  return Object.keys(obj).some((k) => k !== "type" && k !== "description");
}

function findEndpointSpec(
  provider: string,
  endpoint: string
): EndpointSpec | undefined {
  const p = provider.trim().toLowerCase();
  const e = endpoint.trim().toLowerCase();
  return ALL_ENDPOINTS.find(
    (spec) =>
      spec.provider.toLowerCase() === p && spec.endpoint.toLowerCase() === e
  );
}

export interface DiscoverEndpointResult {
  provider: string;
  endpoint: string;
  description?: string;
  score?: number;
  tags?: string[];
  hints?: string[];
  estimatedCostUsd?: number;
}

export async function discoverEndpoints(
  query: string
): Promise<DiscoverEndpointResult[]> {
  const apiKey = getMonidApiKey();
  if (!apiKey) {
    return [];
  }

  try {
    const res = await fetchWithTimeout(
      `${MONID_BASE_URL}/v1/discover`,
      {
        method: "POST",
        headers: getAuthHeaders(apiKey),
        body: JSON.stringify({ query }),
        cache: "no-store",
      },
      15_000
    );

    if (!res.ok) {
      return [];
    }

    const { okJson, raw: json } = await parseJsonResponse(res);
    if (!okJson) {
      return [];
    }
    const list = Array.isArray(json.results)
      ? json.results
      : Array.isArray(json.endpoints)
        ? json.endpoints
        : Array.isArray(json.data)
          ? json.data
          : [];

    return list
      .map((item): DiscoverEndpointResult | null => {
        const rec = toRecord(item);
        const provider =
          typeof rec.provider === "string" ? rec.provider : undefined;
        const endpoint =
          typeof rec.endpoint === "string"
            ? rec.endpoint
            : typeof rec.path === "string"
              ? rec.path
              : undefined;
        if (!provider || !endpoint) return null;
        const priceObj = toRecord(rec.price);
        const parsedPrice = parsePriceAmount(priceObj.amount ?? rec.price);
        return {
          provider,
          endpoint,
          description:
            typeof rec.description === "string" ? rec.description : undefined,
          score: typeof rec.score === "number" ? rec.score : undefined,
          tags: Array.isArray(rec.tags)
            ? rec.tags.filter((t): t is string => typeof t === "string")
            : undefined,
          hints: Array.isArray(rec.hints)
            ? rec.hints.filter((h): h is string => typeof h === "string")
            : undefined,
          estimatedCostUsd: parsedPrice.amount,
        };
      })
      .filter((x): x is DiscoverEndpointResult => x !== null);
  } catch {
    return [];
  }
}

export async function inspectEndpoint(
  provider: string,
  endpoint: string,
  sourceOverride?: MonidPreflightItem["source"]
): Promise<MonidPreflightItem> {
  const spec = findEndpointSpec(provider, endpoint);
  const source: MonidPreflightItem["source"] =
    sourceOverride ?? spec?.source ?? "tiktok_shop";
  const checkedAt = new Date().toISOString();

  const fallbackItem: MonidPreflightItem = {
    source,
    provider,
    endpoint,
    estimatedCostUsd: spec?.fallbackEstimatedCostUsd ?? 0,
    billingModel: spec?.fallbackBillingModel ?? "UNKNOWN",
    health: "unknown",
    p50Ms: null,
    p95Ms: null,
    inputWrapper: spec?.defaultWrapper ?? "body",
    requiredFields: spec?.defaultRequiredFields ?? [],
    checkedAt,
  };

  const apiKey = getMonidApiKey();
  if (!apiKey) {
    return fallbackItem;
  }

  try {
    const res = await fetchWithTimeout(
      `${MONID_BASE_URL}/v1/inspect`,
      {
        method: "POST",
        headers: getAuthHeaders(apiKey),
        body: JSON.stringify({ provider, endpoint }),
        cache: "no-store",
      },
      15_000
    );

    if (!res.ok) {
      return fallbackItem;
    }

    const { okJson, raw } = await parseJsonResponse(res);
    if (!okJson) {
      return fallbackItem;
    }
    const data = toRecord(raw.data ?? raw);

    // Verified live fact: inspect returns schema in `input.queryParams` / `input.body`
    const inputObj = toRecord(data.input ?? data.inputSchema);
    const hasQueryParams = hasSchemaFields(inputObj.queryParams);
    const hasBody = hasSchemaFields(inputObj.body);

    let inputWrapper: "queryParams" | "body" =
      spec?.defaultWrapper ?? "body";
    let requiredFields: string[] = spec?.defaultRequiredFields ?? [];

    if (hasQueryParams && !hasBody) {
      inputWrapper = "queryParams";
      const extracted = extractRequiredFields(inputObj.queryParams);
      if (extracted.length > 0) requiredFields = extracted;
    } else if (hasBody) {
      inputWrapper = "body";
      const extracted = extractRequiredFields(inputObj.body);
      if (extracted.length > 0) requiredFields = extracted;
    } else if (hasQueryParams) {
      inputWrapper = "queryParams";
      const extracted = extractRequiredFields(inputObj.queryParams);
      if (extracted.length > 0) requiredFields = extracted;
    }

    const priceObj = toRecord(data.price ?? data.pricing);
    const parsedPrice = parsePriceAmount(
      priceObj.amount ?? priceObj.value ?? data.price ?? spec?.fallbackEstimatedCostUsd
    );

    const billingModel = normalizeBillingModel(
      priceObj.type ??
        priceObj.model ??
        priceObj.billingModel ??
        data.billingModel ??
        (parsedPrice.amount === 0 ? "FREE" : spec?.fallbackBillingModel)
    );

    const runTimeObj = toRecord(
      data.runTimeMs ?? data.latencyMs ?? toRecord(data.metrics).runTimeMs
    );
    const p50Ms =
      typeof runTimeObj.p50 === "number" && Number.isFinite(runTimeObj.p50)
        ? Math.round(runTimeObj.p50)
        : null;
    const p95Ms =
      typeof runTimeObj.p95 === "number" && Number.isFinite(runTimeObj.p95)
        ? Math.round(runTimeObj.p95)
        : null;

    const healthRaw =
      data.health ?? toRecord(data.status).health ?? data.status;

    return {
      source,
      provider,
      endpoint,
      estimatedCostUsd: Number(parsedPrice.amount.toFixed(6)),
      billingModel:
        billingModel === "UNKNOWN" && spec
          ? spec.fallbackBillingModel
          : billingModel,
      health: normalizeHealthStatus(healthRaw),
      p50Ms,
      p95Ms,
      inputWrapper,
      requiredFields,
      inputSchema: toRecord(inputObj[inputWrapper]),
      checkedAt,
    };
  } catch {
    return fallbackItem;
  }
}

export interface RunMonidEndpointOptions {
  source: MonidPreflightItem["source"];
  provider: string;
  endpoint: string;
  inputWrapper: "queryParams" | "body";
  payload: Record<string, unknown>;
  requiredFields?: string[];
  inputSchema?: Record<string, unknown>;
  maxCostUsd?: number;
  estimatedCostUsd?: number;
  billingModel?: MonidBillingModel;
  timeoutMs?: number;
}

export interface RunMonidResult {
  ok: boolean;
  data: unknown;
  receipt: MonidReceipt;
  raw?: unknown;
}

function extractProviderHttpStatus(raw: Record<string, unknown>): number | null {
  const providerResp = toRecord(raw.providerResponse);
  const candidates = [
    providerResp.httpStatus,
    providerResp.statusCode,
    providerResp.status,
    raw.providerHttpStatus,
  ];
  for (const val of candidates) {
    if (typeof val === "number" && Number.isFinite(val)) {
      return val;
    }
  }
  return null;
}

function extractRawProviderPayload(raw: Record<string, unknown>): unknown {
  const providerResp = toRecord(raw.providerResponse);
  if ("body" in providerResp && providerResp.body !== undefined) {
    return providerResp.body;
  }
  if ("data" in providerResp && providerResp.data !== undefined) {
    return providerResp.data;
  }
  if ("result" in raw && raw.result !== undefined) {
    return raw.result;
  }
  if ("output" in raw && raw.output !== undefined) {
    return raw.output;
  }
  if ("data" in raw && raw.data !== undefined) {
    return raw.data;
  }
  return raw;
}

export function isDeferredOutput(raw: unknown): boolean {
  const envelope = toRecord(raw);
  const provider = toRecord(envelope.providerResponse);
  return typeof envelope.runId === "string" && envelope.status === "COMPLETED" &&
    provider.body == null && provider.data == null && envelope.result == null && envelope.output == null && envelope.data == null;
}

function extractProviderPayload(raw: Record<string, unknown>): unknown {
  return redactUpstreamPayload(extractRawProviderPayload(raw), [getMonidApiKey() ?? undefined, process.env.THESYS_API_KEY]);
}

function extractActualCost(
  raw: Record<string, unknown>,
  fallback: number,
  billingModel: MonidBillingModel = "UNKNOWN"
): {
  amount: number;
  currency: string;
  reconciliationStatus: "settled" | "unreconciled";
} {
  const safeFallback = safeFiniteCost(fallback, 0);
  const billing = toRecord(raw.billing);
  const price = toRecord(raw.price);
  const candidate =
    raw.actualCost ??
    raw.settledCost ??
    raw.cost ??
    billing.cost ??
    billing.amount ??
    price.amount ??
    raw.chargedAmount;

  const hasMarker = hasUnreconciledStatusMarker(raw);

  if (candidate === undefined || candidate === null) {
    const isPaidEndpoint = billingModel !== "FREE" && safeFallback > 0;
    return {
      amount: safeFallback,
      currency: "USD",
      reconciliationStatus:
        hasMarker || isPaidEndpoint ? "unreconciled" : "settled",
    };
  }
  const parsed = parsePriceAmount(candidate);
  const amount = safeFiniteCost(parsed.amount, safeFallback);
  const isSuspiciousZeroOnPaid =
    hasMarker ||
    (typeof candidate === "number" && !Number.isFinite(candidate));
  return {
    amount,
    currency: parsed.currency || "USD",
    reconciliationStatus: isSuspiciousZeroOnPaid ? "unreconciled" : "settled",
  };
}

function extractErrorMessage(raw: Record<string, unknown>): string | undefined {
  if (typeof raw.error === "string" && raw.error.trim()) {
    return redactSecrets(raw.error);
  }
  const errObj = toRecord(raw.error);
  if (typeof errObj.message === "string" && errObj.message.trim()) {
    return redactSecrets(errObj.message);
  }
  if (typeof raw.message === "string" && raw.message.trim()) {
    return redactSecrets(raw.message);
  }
  const providerResp = toRecord(raw.providerResponse);
  const providerBody = toRecord(providerResp.body);
  if (typeof providerBody.error === "string") {
    return redactSecrets(providerBody.error);
  }
  if (typeof providerBody.message === "string") {
    return redactSecrets(providerBody.message);
  }
  if (typeof providerResp.error === "string") {
    return redactSecrets(providerResp.error);
  }
  return undefined;
}

function mapLifecycleStatus(
  rawStatus: unknown,
  providerHttpStatus: number | null
): { status: MonidRunStatus; recognized: boolean } {
  const upper =
    typeof rawStatus === "string" ? rawStatus.trim().toUpperCase() : "";

  if (upper === "COMPLETED" || upper === "SUCCEEDED" || upper === "SUCCESS") {
    // CRITICAL: Check BOTH lifecycle status AND providerResponse.httpStatus
    if (providerHttpStatus !== null && providerHttpStatus >= 400) {
      return { status: "PROVIDER_ERROR", recognized: true };
    }
    return { status: "COMPLETED", recognized: true };
  }
  if (upper === "CREATED" || upper === "QUEUED" || upper === "PENDING") {
    return { status: "CREATED", recognized: true };
  }
  if (upper === "RUNNING" || upper === "IN_PROGRESS" || upper === "PROCESSING") {
    return { status: "RUNNING", recognized: true };
  }
  if (
    upper === "FAILED" ||
    upper === "ERROR" ||
    upper === "CANCELLED" ||
    upper === "STOPPED_UNSETTLED" ||
    upper === "UNRESOLVED"
  ) {
    return { status: "FAILED", recognized: true };
  }
  if (upper === "TIMEOUT" || upper === "TIMED_OUT") {
    return { status: "TIMEOUT", recognized: true };
  }
  if (upper === "BLOCKED" || upper === "MAX_COST_EXCEEDED") {
    return { status: "BLOCKED", recognized: true };
  }
  return { status: "RUNNING", recognized: false };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface PollRunOptions {
  maxAttempts?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  singleCheck?: boolean;
  expectedProvider?: string;
  expectedEndpoint?: string;
}

export interface PollRunResult {
  receipt: MonidReceipt;
  data: unknown;
}

export async function pollRun(
  runId: string,
  options: PollRunOptions = {}
): Promise<PollRunResult> {
  const startedAt = Date.now();
  const persisted = await getRunRecord(runId);
  const nowIso = new Date().toISOString();

  const baseSource = persisted?.source ?? "tiktok_shop";
  const baseProvider = persisted?.provider ?? options.expectedProvider ?? "unknown";
  const baseEndpoint = persisted?.endpoint ?? options.expectedEndpoint ?? "unknown";
  const baseEstimated = safeFiniteCost(persisted?.estimatedCostUsd, 0);
  const baseBilling = persisted?.billingModel ?? "UNKNOWN";
  const baseCurrency = persisted?.currency ?? "USD";

  // monid#263: Verify caller-supplied expected metadata does not contradict persisted record
  const expectedProvider =
    (persisted?.provider && persisted.provider !== "unknown"
      ? persisted.provider
      : undefined) ?? options.expectedProvider?.trim();
  const expectedEndpoint =
    (persisted?.endpoint && persisted.endpoint !== "unknown"
      ? persisted.endpoint
      : undefined) ?? options.expectedEndpoint?.trim();

  if (
    persisted &&
    ((options.expectedProvider &&
      persisted.provider.toLowerCase() !==
        options.expectedProvider.trim().toLowerCase()) ||
      (options.expectedEndpoint &&
        persisted.endpoint.toLowerCase() !==
          options.expectedEndpoint.trim().toLowerCase()))
  ) {
    const errMsg = `Run ${runId} metadata mismatch against persisted record (${persisted.provider} ${persisted.endpoint}).`;
    return {
      data: null,
      receipt: finalizeReceipt({
        id: `rcpt_${randomUUID().slice(0, 8)}`,
        runId,
        requestId: persisted.requestId,
        source: baseSource,
        provider: baseProvider,
        endpoint: baseEndpoint,
        status: "PROVIDER_ERROR",
        providerHttpStatus: null,
        estimatedCostUsd: baseEstimated,
        actualCostUsd: 0,
        billingModel: baseBilling,
        currency: baseCurrency,
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt: nowIso,
        errorMessage: errMsg,
        zeroBilledOnError: true,
        errorCategory: "downstream_engine",
      }),
    };
  }

  const apiKey = getMonidApiKey();
  if (!apiKey) {
    return {
      data: null,
      receipt: finalizeReceipt({
        id: `rcpt_${randomUUID().slice(0, 8)}`,
        runId,
        source: baseSource,
        provider: baseProvider,
        endpoint: baseEndpoint,
        status: "FAILED",
        providerHttpStatus: null,
        estimatedCostUsd: baseEstimated,
        actualCostUsd: 0,
        billingModel: baseBilling,
        currency: baseCurrency,
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt: nowIso,
        errorMessage: "MONID_API_KEY is not configured on the server.",
        zeroBilledOnError: true,
      }),
    };
  }

  const maxAttempts = options.singleCheck ? 1 : (options.maxAttempts ?? 12);
  let delayMs = options.initialDelayMs ?? 1200;
  const maxDelayMs = options.maxDelayMs ?? 6000;
  let unrecognizedCount = 0;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetchWithTimeout(
        `${MONID_BASE_URL}/v1/runs/${encodeURIComponent(runId)}`,
        {
          method: "GET",
          headers: getAuthHeaders(apiKey),
          cache: "no-store",
        },
        20_000
      );

      const { okJson, raw } = await parseJsonResponse(res);
      const providerHttpStatus = extractProviderHttpStatus(raw);
      const { status, recognized } = mapLifecycleStatus(
        okJson ? raw.status : undefined,
        providerHttpStatus
      );
      const requestId =
        typeof raw.requestId === "string"
          ? raw.requestId
          : persisted?.requestId;

      // monid#263: Verify polled response provider/endpoint matches persisted/expected metadata
      const polledProvider =
        typeof raw.provider === "string" && raw.provider.trim()
          ? raw.provider.trim()
          : undefined;
      const polledEndpoint =
        typeof raw.endpoint === "string" && raw.endpoint.trim()
          ? raw.endpoint.trim()
          : typeof raw.path === "string" && raw.path.trim()
            ? raw.path.trim()
            : undefined;
      const providerMismatch =
        Boolean(expectedProvider && polledProvider) &&
        expectedProvider!.toLowerCase() !== polledProvider!.toLowerCase();
      const endpointMismatch =
        Boolean(expectedEndpoint && polledEndpoint) &&
        expectedEndpoint!.toLowerCase() !== polledEndpoint!.toLowerCase();

      if (okJson && (providerMismatch || endpointMismatch)) {
        const errMsg = `Polled run ${runId} returned mismatched target (${polledProvider ?? "unknown"} ${polledEndpoint ?? "unknown"}) vs expected (${expectedProvider ?? "unknown"} ${expectedEndpoint ?? "unknown"}).`;
        await updateRunRecord(runId, {
          status: "PROVIDER_ERROR",
          providerHttpStatus,
          actualCostUsd: 0,
          errorMessage: errMsg,
        });
        return {
          data: null,
          receipt: finalizeReceipt({
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId,
            requestId,
            source: baseSource,
            provider: baseProvider,
            endpoint: baseEndpoint,
            status: "PROVIDER_ERROR",
            providerHttpStatus,
            estimatedCostUsd: baseEstimated,
            actualCostUsd: 0,
            billingModel: baseBilling,
            currency: baseCurrency,
            elapsedMs: Date.now() - startedAt,
            itemCount: 0,
            cached: false,
            capturedAt: new Date().toISOString(),
            errorMessage: errMsg,
            zeroBilledOnError: true,
            errorCategory: "downstream_engine",
          }),
        };
      }

      if (!res.ok) {
        const errMsg =
          extractErrorMessage(raw) ?? `Monid poll failed with HTTP ${res.status}`;
        await updateRunRecord(runId, {
          status: "FAILED",
          providerHttpStatus,
          errorMessage: errMsg,
          actualCostUsd: 0,
        });
        return {
          data: null,
          receipt: finalizeReceipt({
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId,
            requestId,
            source: baseSource,
            provider: baseProvider,
            endpoint: baseEndpoint,
            status: "FAILED",
            providerHttpStatus,
            estimatedCostUsd: baseEstimated,
            actualCostUsd: 0,
            billingModel: baseBilling,
            currency: baseCurrency,
            elapsedMs: Date.now() - startedAt,
            itemCount: 0,
            cached: false,
            capturedAt: new Date().toISOString(),
            errorMessage: errMsg,
            zeroBilledOnError: true,
          }),
        };
      }

      if (!recognized) {
        unrecognizedCount += 1;
        // PR #423: bounded backoff on unrecognized statuses instead of infinite loop
        if (options.singleCheck || unrecognizedCount >= 3) {
          const errMsg = `Unrecognized Monid run status: ${String(raw.status ?? "unknown")}`;
          await updateRunRecord(runId, {
            status: "TIMEOUT",
            errorMessage: errMsg,
            actualCostUsd: 0,
          });
          return {
            data: null,
            receipt: finalizeReceipt({
              id: `rcpt_${randomUUID().slice(0, 8)}`,
              runId,
              requestId,
              source: baseSource,
              provider: baseProvider,
              endpoint: baseEndpoint,
              status: "TIMEOUT",
              providerHttpStatus,
              estimatedCostUsd: baseEstimated,
              actualCostUsd: 0,
              billingModel: baseBilling,
              currency: baseCurrency,
              elapsedMs: Date.now() - startedAt,
              itemCount: 0,
              cached: false,
              capturedAt: new Date().toISOString(),
              errorMessage: errMsg,
              zeroBilledOnError: true,
            }),
          };
        }
      } else {
        unrecognizedCount = 0;
      }

      if (status === "COMPLETED") {
        const costInfo = extractActualCost(raw, baseEstimated, baseBilling);
        const payload = extractProviderPayload(raw);
        await updateRunRecord(runId, {
          status: "COMPLETED",
          providerHttpStatus,
          actualCostUsd: costInfo.amount,
          currency: costInfo.currency,
          requestId,
        });
        return {
          data: payload,
          receipt: finalizeReceipt({
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId,
            requestId,
            source: baseSource,
            provider: baseProvider,
            endpoint: baseEndpoint,
            status: "COMPLETED",
            providerHttpStatus,
            estimatedCostUsd: baseEstimated,
            actualCostUsd: costInfo.amount,
            billingModel: baseBilling,
            currency: costInfo.currency,
            elapsedMs: Date.now() - startedAt,
            itemCount: 0,
            cached: false,
            capturedAt: new Date().toISOString(),
            reconciliationStatus: costInfo.reconciliationStatus,
          }),
        };
      }

      if (
        status === "PROVIDER_ERROR" ||
        status === "FAILED" ||
        status === "TIMEOUT" ||
        status === "BLOCKED"
      ) {
        const unreconciled = hasUnreconciledStatusMarker(raw);
        const errMsg =
          extractErrorMessage(raw) ??
          (unreconciled
            ? `Run ended in unsettled billing state (${String(raw.status ?? "UNRESOLVED")})`
            : status === "PROVIDER_ERROR"
              ? `Provider returned HTTP ${providerHttpStatus}`
              : `Run ended with status ${status}`);
        const actualCostUsd = unreconciled
          ? extractActualCost(raw, baseEstimated, baseBilling).amount
          : 0;
        await updateRunRecord(runId, {
          status,
          providerHttpStatus,
          actualCostUsd,
          errorMessage: errMsg,
        });
        return {
          data: null,
          receipt: finalizeReceipt({
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId,
            requestId,
            source: baseSource,
            provider: baseProvider,
            endpoint: baseEndpoint,
            status,
            providerHttpStatus,
            estimatedCostUsd: baseEstimated,
            actualCostUsd,
            billingModel: baseBilling,
            currency: baseCurrency,
            elapsedMs: Date.now() - startedAt,
            itemCount: 0,
            cached: false,
            capturedAt: new Date().toISOString(),
            errorMessage: errMsg,
            zeroBilledOnError: !unreconciled,
            reconciliationStatus: unreconciled ? "unreconciled" : "zero_on_error",
          }),
        };
      }

      // Still CREATED or RUNNING
      await updateRunRecord(runId, { status, providerHttpStatus, requestId });

      if (options.singleCheck || attempt === maxAttempts - 1) {
        return {
          data: null,
          receipt: finalizeReceipt({
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId,
            requestId,
            source: baseSource,
            provider: baseProvider,
            endpoint: baseEndpoint,
            status: options.singleCheck ? status : "TIMEOUT",
            providerHttpStatus,
            estimatedCostUsd: baseEstimated,
            actualCostUsd: 0,
            billingModel: baseBilling,
            currency: baseCurrency,
            elapsedMs: Date.now() - startedAt,
            itemCount: 0,
            cached: false,
            capturedAt: new Date().toISOString(),
            errorMessage: options.singleCheck
              ? undefined
              : "Timed out waiting for async Monid run to complete.",
            zeroBilledOnError: options.singleCheck ? undefined : true,
          }),
        };
      }

      await sleep(delayMs);
      delayMs = Math.min(maxDelayMs, Math.round(delayMs * 1.5));
    } catch (err) {
      const errMsg =
        redactSecrets(
          err instanceof Error ? err.message : "Network error polling Monid run"
        ) ?? "Network error polling Monid run";
      if (attempt === maxAttempts - 1) {
        await updateRunRecord(runId, {
          status: "FAILED",
          actualCostUsd: 0,
          errorMessage: errMsg,
        });
        return {
          data: null,
          receipt: finalizeReceipt(
            {
              id: `rcpt_${randomUUID().slice(0, 8)}`,
              runId,
              source: baseSource,
              provider: baseProvider,
              endpoint: baseEndpoint,
              status: "FAILED",
              providerHttpStatus: null,
              estimatedCostUsd: baseEstimated,
              actualCostUsd: 0,
              billingModel: baseBilling,
              currency: baseCurrency,
              elapsedMs: Date.now() - startedAt,
              itemCount: 0,
              cached: false,
              capturedAt: new Date().toISOString(),
              errorMessage: errMsg,
              zeroBilledOnError: true,
            },
            { isNetworkError: true }
          ),
        };
      }
      await sleep(delayMs);
      delayMs = Math.min(maxDelayMs, Math.round(delayMs * 1.5));
    }
  }

  return {
    data: null,
    receipt: finalizeReceipt({
      id: `rcpt_${randomUUID().slice(0, 8)}`,
      runId,
      source: baseSource,
      provider: baseProvider,
      endpoint: baseEndpoint,
      status: "TIMEOUT",
      providerHttpStatus: null,
      estimatedCostUsd: baseEstimated,
      actualCostUsd: 0,
      billingModel: baseBilling,
      currency: baseCurrency,
      elapsedMs: Date.now() - startedAt,
      itemCount: 0,
      cached: false,
      capturedAt: new Date().toISOString(),
      errorMessage: "Polling exceeded max attempts.",
      zeroBilledOnError: true,
    }),
  };
}

export async function runMonidEndpoint(
  options: RunMonidEndpointOptions
): Promise<RunMonidResult> {
  const startedAt = Date.now();
  const capturedAt = new Date().toISOString();
  const spec = findEndpointSpec(options.provider, options.endpoint);
  const estimatedCostUsd = safeFiniteCost(
    options.estimatedCostUsd ?? spec?.fallbackEstimatedCostUsd,
    0
  );
  const billingModel =
    options.billingModel ?? spec?.fallbackBillingModel ?? "UNKNOWN";
  const localRunId = `local_${randomUUID().slice(0, 12)}`;

  // 1. Endpoint whitelist check
  if (!isEndpointWhitelisted(options.provider, options.endpoint)) {
    return {
      ok: false,
      data: null,
      receipt: finalizeReceipt({
        id: `rcpt_${randomUUID().slice(0, 8)}`,
        runId: localRunId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "BLOCKED",
        providerHttpStatus: null,
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt,
        errorMessage: `Endpoint ${options.provider} ${options.endpoint} is not in the approved whitelist.`,
        zeroBilledOnError: true,
      }),
    };
  }

  const missing = (options.requiredFields ?? spec?.defaultRequiredFields ?? []).filter((field) => options.payload[field] === undefined || options.payload[field] === null || options.payload[field] === "");
  const schemaErrors = validateProviderFields(options.inputSchema, options.payload);
  if (missing.length || schemaErrors.length) {
    return { ok: false, data: null, receipt: finalizeReceipt({
      id: `rcpt_${randomUUID().slice(0, 8)}`, runId: localRunId, source: options.source,
      provider: options.provider, endpoint: options.endpoint, status: "BLOCKED",
      estimatedCostUsd, actualCostUsd: 0, billingModel, currency: "USD",
      elapsedMs: Date.now() - startedAt, itemCount: 0, cached: false, capturedAt,
      errorMessage: `Provider schema validation failed: ${[...missing,...schemaErrors].join(", ")}`,
      zeroBilledOnError: true, errorCategory: "schema_validation",
    }) };
  }

  // 2. Budget cap pre-check
  if (
    typeof options.maxCostUsd === "number" &&
    estimatedCostUsd > options.maxCostUsd + 1e-9
  ) {
    return {
      ok: false,
      data: null,
      receipt: finalizeReceipt({
        id: `rcpt_${randomUUID().slice(0, 8)}`,
        runId: localRunId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "BLOCKED",
        providerHttpStatus: null,
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt,
        errorMessage: `Estimated cost ($${estimatedCostUsd.toFixed(4)}) exceeds maxCost cap ($${options.maxCostUsd.toFixed(4)}).`,
        zeroBilledOnError: true,
      }),
    };
  }

  const apiKey = getMonidApiKey();
  if (!apiKey) {
    return {
      ok: false,
      data: null,
      receipt: finalizeReceipt({
        id: `rcpt_${randomUUID().slice(0, 8)}`,
        runId: localRunId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "FAILED",
        providerHttpStatus: null,
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt,
        errorMessage: "MONID_API_KEY is not configured on the server.",
        zeroBilledOnError: true,
      }),
    };
  }

  // 3. Strict input wrapper (queryParams vs body per PR #424 + scalar coercion per monid#400)
  const input =
    options.inputWrapper === "queryParams"
      ? { queryParams: coerceScalarQueryParams(options.payload) }
      : { body: options.payload };

  const requestBody: Record<string, unknown> = {
    provider: options.provider,
    endpoint: options.endpoint,
    input,
  };
  if (typeof options.maxCostUsd === "number" && options.maxCostUsd >= 0) {
    requestBody.maxCost = options.maxCostUsd;
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 90_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${MONID_BASE_URL}/v1/run`, {
      method: "POST",
      headers: getAuthHeaders(apiKey),
      body: JSON.stringify(requestBody),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    const { okJson, raw } = await parseJsonResponse(res);
    const runId =
      typeof raw.runId === "string" && raw.runId.trim()
        ? raw.runId.trim()
        : typeof raw.id === "string" && raw.id.trim()
          ? raw.id.trim()
          : localRunId;
    const requestId =
      typeof raw.requestId === "string" ? raw.requestId : undefined;
    const providerHttpStatus = extractProviderHttpStatus(raw);

    // Handle HTTP 402, MAX_COST_EXCEEDED, INSUFFICIENT_BALANCE, or BLOCKED
    const errCode = String(
      raw.code ?? toRecord(raw.error).code ?? ""
    ).toUpperCase();
    const rawStatusUpper = String(raw.status ?? "").toUpperCase();
    if (
      res.status === 402 ||
      errCode === "MAX_COST_EXCEEDED" ||
      errCode === "INSUFFICIENT_BALANCE" ||
      errCode === "BLOCKED" ||
      rawStatusUpper === "BLOCKED" ||
      rawStatusUpper === "MAX_COST_EXCEEDED"
    ) {
      const errMsg =
        extractErrorMessage(raw) ??
        "Monid blocked execution due to insufficient balance or maxCost cap.";
      await persistRunRecord({
        runId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "BLOCKED",
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        createdAt: capturedAt,
        updatedAt: new Date().toISOString(),
        providerHttpStatus,
        requestId,
        errorMessage: errMsg,
      });
      return {
        ok: false,
        data: null,
        raw,
        receipt: finalizeReceipt({
          id: `rcpt_${randomUUID().slice(0, 8)}`,
          runId,
          requestId,
          source: options.source,
          provider: options.provider,
          endpoint: options.endpoint,
          status: "BLOCKED",
          providerHttpStatus,
          estimatedCostUsd,
          actualCostUsd: 0,
          billingModel,
          currency: "USD",
          elapsedMs: Date.now() - startedAt,
          itemCount: 0,
          cached: false,
          capturedAt: new Date().toISOString(),
          errorMessage: errMsg,
          zeroBilledOnError: true,
        }),
      };
    }

    // Async 202 path: persist runId BEFORE polling (monid#26)
    if (res.status === 202) {
      await persistRunRecord({
        runId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "CREATED",
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        createdAt: capturedAt,
        updatedAt: new Date().toISOString(),
        providerHttpStatus,
        requestId,
      });

      const polled = await pollRun(runId, {
        expectedProvider: options.provider,
        expectedEndpoint: options.endpoint,
      });
      return {
        ok: polled.receipt.status === "COMPLETED",
        data: polled.data,
        raw,
        receipt: {
          ...polled.receipt,
          elapsedMs: Date.now() - startedAt,
        },
      };
    }

    // Non-2xx Monid gateway error
    if (!res.ok) {
      const errMsg =
        extractErrorMessage(raw) ??
        `Monid gateway returned HTTP ${res.status}`;
      await persistRunRecord({
        runId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "FAILED",
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        createdAt: capturedAt,
        updatedAt: new Date().toISOString(),
        providerHttpStatus,
        requestId,
        errorMessage: errMsg,
      });
      return {
        ok: false,
        data: null,
        raw,
        receipt: finalizeReceipt({
          id: `rcpt_${randomUUID().slice(0, 8)}`,
          runId,
          requestId,
          source: options.source,
          provider: options.provider,
          endpoint: options.endpoint,
          status: "FAILED",
          providerHttpStatus,
          estimatedCostUsd,
          actualCostUsd: 0,
          billingModel,
          currency: "USD",
          elapsedMs: Date.now() - startedAt,
          itemCount: 0,
          cached: false,
          capturedAt: new Date().toISOString(),
          errorMessage: errMsg,
          zeroBilledOnError: true,
        }),
      };
    }

    // Non-JSON 2xx response must not be misclassified as a successful billed run
    if (!okJson) {
      const errMsg = `Monid returned a non-JSON response (HTTP ${res.status})`;
      await persistRunRecord({
        runId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "FAILED",
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        createdAt: capturedAt,
        updatedAt: new Date().toISOString(),
        providerHttpStatus,
        requestId,
        errorMessage: errMsg,
      });
      return {
        ok: false,
        data: null,
        raw,
        receipt: finalizeReceipt({
          id: `rcpt_${randomUUID().slice(0, 8)}`,
          runId,
          requestId,
          source: options.source,
          provider: options.provider,
          endpoint: options.endpoint,
          status: "FAILED",
          providerHttpStatus,
          estimatedCostUsd,
          actualCostUsd: 0,
          billingModel,
          currency: "USD",
          elapsedMs: Date.now() - startedAt,
          itemCount: 0,
          cached: false,
          capturedAt: new Date().toISOString(),
          errorMessage: errMsg,
          zeroBilledOnError: true,
        }),
      };
    }

    // Sync 200 path: check BOTH lifecycle status AND providerResponse.httpStatus
    const { status, recognized } = mapLifecycleStatus(
      raw.status ?? "COMPLETED",
      providerHttpStatus
    );

    // If sync response actually returned CREATED/RUNNING, persist & poll (only when server returned a real runId)
    if (status === "CREATED" || status === "RUNNING") {
      if (runId === localRunId) {
        const errMsg = recognized
          ? `Monid returned ${status} without a pollable runId`
          : `Unrecognized Monid run status: ${String(raw.status ?? "unknown")}`;
        await persistRunRecord({
          runId,
          source: options.source,
          provider: options.provider,
          endpoint: options.endpoint,
          status: "FAILED",
          estimatedCostUsd,
          actualCostUsd: 0,
          billingModel,
          currency: "USD",
          createdAt: capturedAt,
          updatedAt: new Date().toISOString(),
          providerHttpStatus,
          requestId,
          errorMessage: errMsg,
        });
        return {
          ok: false,
          data: null,
          raw,
          receipt: finalizeReceipt({
            id: `rcpt_${randomUUID().slice(0, 8)}`,
            runId,
            requestId,
            source: options.source,
            provider: options.provider,
            endpoint: options.endpoint,
            status: "FAILED",
            providerHttpStatus,
            estimatedCostUsd,
            actualCostUsd: 0,
            billingModel,
            currency: "USD",
            elapsedMs: Date.now() - startedAt,
            itemCount: 0,
            cached: false,
            capturedAt: new Date().toISOString(),
            errorMessage: errMsg,
            zeroBilledOnError: true,
          }),
        };
      }
      await persistRunRecord({
        runId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status,
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        currency: "USD",
        createdAt: capturedAt,
        updatedAt: new Date().toISOString(),
        providerHttpStatus,
        requestId,
      });
      const polled = await pollRun(runId, {
        expectedProvider: options.provider,
        expectedEndpoint: options.endpoint,
      });
      return {
        ok: polled.receipt.status === "COMPLETED",
        data: polled.data,
        raw,
        receipt: {
          ...polled.receipt,
          elapsedMs: Date.now() - startedAt,
        },
      };
    }

    if (status !== "COMPLETED") {
      const unreconciled = hasUnreconciledStatusMarker(raw);
      const errMsg =
        extractErrorMessage(raw) ??
        (unreconciled
          ? `Run ended in unsettled billing state (${String(raw.status ?? "UNRESOLVED")})`
          : status === "PROVIDER_ERROR"
            ? `Provider returned HTTP ${providerHttpStatus}`
            : `Run failed with status ${status}`);
      const actualCostUsd = unreconciled
        ? extractActualCost(raw, estimatedCostUsd, billingModel).amount
        : 0;
      await persistRunRecord({
        runId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status,
        estimatedCostUsd,
        actualCostUsd,
        billingModel,
        currency: "USD",
        createdAt: capturedAt,
        updatedAt: new Date().toISOString(),
        providerHttpStatus,
        requestId,
        errorMessage: errMsg,
      });
      return {
        ok: false,
        data: null,
        raw,
        receipt: finalizeReceipt({
          id: `rcpt_${randomUUID().slice(0, 8)}`,
          runId,
          requestId,
          source: options.source,
          provider: options.provider,
          endpoint: options.endpoint,
          status,
          providerHttpStatus,
          estimatedCostUsd,
          actualCostUsd,
          billingModel,
          currency: "USD",
          elapsedMs: Date.now() - startedAt,
          itemCount: 0,
          cached: false,
          capturedAt: new Date().toISOString(),
          errorMessage: errMsg,
          zeroBilledOnError: !unreconciled,
          reconciliationStatus: unreconciled ? "unreconciled" : "zero_on_error",
        }),
      };
    }

    const costInfo = extractActualCost(raw, estimatedCostUsd, billingModel);
    const payload = extractProviderPayload(raw);

    await persistRunRecord({
      runId,
      source: options.source,
      provider: options.provider,
      endpoint: options.endpoint,
      status: "COMPLETED",
      estimatedCostUsd,
      actualCostUsd: costInfo.amount,
      billingModel,
      currency: costInfo.currency,
      createdAt: capturedAt,
      updatedAt: new Date().toISOString(),
      providerHttpStatus,
      requestId,
    });

    if (isDeferredOutput(raw)) {
      const recovered = await pollRun(runId, { singleCheck: true, expectedProvider: options.provider, expectedEndpoint: options.endpoint });
      const ok = recovered.receipt.status === "COMPLETED" && !isDeferredOutput(recovered.data);
      return { ok, data: ok ? recovered.data : null, receipt: ok ? recovered.receipt : { ...recovered.receipt, status: "PROVIDER_ERROR", errorMessage: "Paid run completed but its retained output is not yet available." } };
    }

    return {
      ok: true,
      data: payload,
      raw,
      receipt: finalizeReceipt({
        id: `rcpt_${randomUUID().slice(0, 8)}`,
        runId,
        requestId,
        source: options.source,
        provider: options.provider,
        endpoint: options.endpoint,
        status: "COMPLETED",
        providerHttpStatus,
        estimatedCostUsd,
        actualCostUsd: costInfo.amount,
        billingModel,
        currency: costInfo.currency,
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt: new Date().toISOString(),
        reconciliationStatus: costInfo.reconciliationStatus,
      }),
    };
  } catch (err) {
    clearTimeout(timer);
    const isAbort = err instanceof Error && err.name === "AbortError";
    const status: MonidRunStatus = isAbort ? "TIMEOUT" : "FAILED";
    const errMsg = isAbort
      ? `Request timed out after ${Math.round(timeoutMs / 1000)}s`
      : redactSecrets(
          err instanceof Error
            ? err.message
            : "Unexpected error calling Monid"
        ) ?? "Unexpected error calling Monid";

    return {
      ok: false,
      data: null,
      receipt: finalizeReceipt(
        {
          id: `rcpt_${randomUUID().slice(0, 8)}`,
          runId: localRunId,
          source: options.source,
          provider: options.provider,
          endpoint: options.endpoint,
          status,
          providerHttpStatus: null,
          estimatedCostUsd,
          actualCostUsd: 0,
          billingModel,
          currency: "USD",
          elapsedMs: Date.now() - startedAt,
          itemCount: 0,
          cached: false,
          capturedAt: new Date().toISOString(),
          errorMessage: errMsg,
          zeroBilledOnError: true,
        },
        { isNetworkError: true }
      ),
    };
  }
}

export async function getWalletBalance(): Promise<WalletBalance> {
  const checkedAt = new Date().toISOString();
  const apiKey = getMonidApiKey();

  if (!apiKey) {
    return {
      balanceUsd: null,
      currency: "USD",
      checkedAt,
      lowBalance: false,
      error: "MONID_API_KEY is not configured on the server.",
    };
  }

  try {
    const res = await fetchWithTimeout(
      `${MONID_BASE_URL}/v1/wallet/balance`,
      {
        method: "GET",
        headers: getAuthHeaders(apiKey),
        cache: "no-store",
      },
      15_000
    );

    const { okJson, raw } = await parseJsonResponse(res);
    if (!res.ok || !okJson) {
      return {
        balanceUsd: null,
        currency: "USD",
        checkedAt,
        lowBalance: false,
        error:
          extractErrorMessage(raw) ??
          `Failed to fetch wallet balance (HTTP ${res.status})`,
      };
    }

    const data = toRecord(raw.data ?? raw);
    const balanceField =
      data.balance ??
      data.balanceUsd ??
      data.available ??
      data.credits ??
      data.amount;

    const parsed = parsePriceAmount(balanceField);
    const hasBalance = balanceField !== undefined && balanceField !== null;
    const balanceUsd = hasBalance ? Number(parsed.amount.toFixed(4)) : null;

    return {
      balanceUsd,
      currency: parsed.currency || "USD",
      checkedAt,
      lowBalance: balanceUsd !== null && balanceUsd < 0.25,
    };
  } catch (err) {
    return {
      balanceUsd: null,
      currency: "USD",
      checkedAt,
      lowBalance: false,
      error:
        redactSecrets(
          err instanceof Error
            ? err.message
            : "Network error fetching wallet balance"
        ) ?? "Network error fetching wallet balance",
    };
  }
}
