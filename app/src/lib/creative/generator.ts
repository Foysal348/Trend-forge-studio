import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type {
  AdBrief,
  CreativeModality,
  CreativePack,
  MonidBillingModel,
  MonidReceipt,
  PainTheme,
  PersistedMediaAsset,
} from "@/types/trendforge";

const MONID_BASE_URL = "https://api.monid.ai";
const GENERATED_DIR = path.join(process.cwd(), "public", "generated");

export interface GenerateCreativeInput {
  skuId: string;
  skuTitle: string;
  niche: string;
  marginPct: number | null;
  painThemes: PainTheme[];
  evidenceIds: string[];
  modalities: CreativeModality[];
  maxCostUsd: number;
  confirmedPaid?: boolean;
  sellingPoints?: string[];
}

interface MediaProviderConfig {
  modality: "image" | "voice" | "video";
  source: "minimax" | "elevenlabs" | "heygen";
  discoverQuery: string;
  preferredProviders: string[];
  defaultExt: string;
  defaultMime: string;
  fallbackEstimateUsd: number;
}

const MEDIA_CONFIGS: Record<"image" | "voice" | "video", MediaProviderConfig> = {
  image: {
    modality: "image",
    source: "minimax",
    discoverQuery: "minimax image generation",
    preferredProviders: ["minimax", "fal", "replicate", "openai"],
    defaultExt: "png",
    defaultMime: "image/png",
    fallbackEstimateUsd: 0.04,
  },
  voice: {
    modality: "voice",
    source: "elevenlabs",
    discoverQuery: "elevenlabs text to speech voiceover",
    preferredProviders: ["elevenlabs", "minimax", "openai"],
    defaultExt: "mp3",
    defaultMime: "audio/mpeg",
    fallbackEstimateUsd: 0.03,
  },
  video: {
    modality: "video",
    source: "heygen",
    discoverQuery: "heygen avatar video generation",
    preferredProviders: ["heygen", "minimax", "kling"],
    defaultExt: "mp4",
    defaultMime: "video/mp4",
    fallbackEstimateUsd: 0.25,
  },
};

const TRADEMARK_NOTICE =
  "US USPTO automated trademark screening is not yet in Monid's catalog (#88); verify brand rights before running paid ads.";

const KNOWN_TRADEMARK_BRANDS = [
  "NutriBullet",
  "BlendJet",
  "Stanley",
  "Dyson",
  "Theragun",
  "Apple",
  "Nike",
  "Lego",
  "Ninja",
  "Yeti",
  "Cricut",
  "Hydro Flask",
  "Keurig",
  "Vitamix",
  "GoPro",
  "Bose",
  "Sony",
  "Samsung",
  "Instant Pot",
  "Owala",
] as const;

/**
 * Lightweight trademark/brand risk detector (monid#88).
 * Flags ® / ™ marks and well-known consumer brands before paid ad spend.
 */
export function detectTrademarkRisks(text: string): string[] {
  if (!text || typeof text !== "string") {
    return [];
  }

  const found = new Set<string>();

  const symbolMatches = text.matchAll(/([A-Za-z0-9][A-Za-z0-9-]*\s*)?[®™]/g);
  for (const match of symbolMatches) {
    const token = match[0]?.trim();
    if (token) {
      found.add(token);
    }
  }

  for (const brand of KNOWN_TRADEMARK_BRANDS) {
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "i");
    if (regex.test(text)) {
      found.add(brand);
    }
  }

  return Array.from(found);
}

function cleanSentence(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Generates an evidence-grounded AdBrief from SKU metadata and real buyer pain themes.
 * Strictly separates allowed claims vs claims to avoid (no fake reviews or guaranteed-profit claims).
 */
export function buildGroundedAdBrief(input: GenerateCreativeInput): AdBrief {
  const title = cleanSentence(input.skuTitle) || cleanSentence(input.niche);
  const niche = cleanSentence(input.niche);

  const sortedPain = [...input.painThemes].sort((a, b) => {
    const sevWeight = { high: 3, medium: 2, low: 1 };
    return (
      sevWeight[b.severity] * b.frequency - sevWeight[a.severity] * a.frequency
    );
  });

  const topThemes = sortedPain.slice(0, 3);
  const primaryPain = topThemes[0]?.theme ?? "inconsistent quality and durability";
  const secondaryPain = topThemes[1]?.theme ?? "hard-to-clean or flimsy design";
  const topQuote = topThemes[0]?.quotes?.[0]
    ? cleanSentence(topThemes[0].quotes[0]).slice(0, 140)
    : null;

  const sellingPoints =
    input.sellingPoints && input.sellingPoints.length > 0
      ? input.sellingPoints.map(cleanSentence).filter(Boolean)
      : [
          `Directly addresses buyer frustration around ${primaryPain.toLowerCase()}`,
          `Practical everyday build tailored for ${niche} buyers`,
          "Transparent specs and pack contents shown clearly before purchase",
        ];

  const headline = `Tired of ${primaryPain.toLowerCase()}? Meet a smarter ${niche} upgrade.`;

  const targetAudience = `Active ${niche} shoppers comparing TikTok Shop and Amazon options who want reliable performance without ${primaryPain.toLowerCase()}.`;

  const positioningAngle = `Problem-solution positioning grounded in ${topThemes.length > 0 ? `${topThemes.length} observed buyer complaint themes` : "verified listing specs"} — lead with the real friction (${primaryPain.toLowerCase()}), demonstrate the fix visually in the first 3 seconds, and keep every claim verifiable.`;

  const hooks = [
    `Stop wasting money on ${niche} picks that fail on ${primaryPain.toLowerCase()}.`,
    topQuote
      ? `Real shoppers keep saying: "${topQuote}" — here is what to check before you buy.`
      : `Before you buy another ${niche}, check how it handles ${primaryPain.toLowerCase()}.`,
    `3-second durability check: how ${title} handles ${secondaryPain.toLowerCase()} in daily use.`,
  ];

  const script30s = [
    `[0-4s HOOK] If you have ever bought a ${niche} and immediately ran into ${primaryPain.toLowerCase()}, watch this first.`,
    `[4-12s PROBLEM] Across real buyer threads, the #1 complaint is ${primaryPain.toLowerCase()} — closely followed by ${secondaryPain.toLowerCase()}.`,
    `[12-23s DEMO] That is why we spotlight ${title}. Show a close-up, real-time test: ${sellingPoints[0]}. Show exact pack contents and dimensions on screen so there are zero surprises.`,
    `[23-30s CTA] Tap below to check the full specs, current availability, and verified buyer details.`,
  ].join("\n");

  const allowedClaims = [
    ...sellingPoints.slice(0, 3),
    "Observed product specifications, pack count, and physical dimensions from the listing",
    "Direct visual demonstration of setup, usage, and cleanup in real time",
  ];

  const trademarkText = [
    input.skuTitle,
    input.niche,
    ...(input.sellingPoints ?? []),
    ...input.painThemes.map((t) => t.theme),
  ].join(" ");
  const trademarkRiskTerms = detectTrademarkRisks(trademarkText);

  const claimsToAvoid = [
    "No fabricated reviews, fake star ratings, or invented 'viral #1 bestseller' badges",
    "No guaranteed-profit, overnight-results, or unverified medical/clinical claims",
    "No fake countdown timers, artificial scarcity, or unverified before/after edits",
    "No hiding pack size, unit count, or compatibility limits",
    ...(trademarkRiskTerms.length > 0
      ? [
          `Brand/trademark risk detected (${trademarkRiskTerms.join(", ")}): do not use protected brand names or ®/™ marks in ad copy, headlines, or targeting without authorization`,
        ]
      : [
          "Do not reference third-party trademarked brand names or ®/™ marks without verifying brand rights",
        ]),
  ];

  const groundedPainPoints = topThemes.map(
    (t) => `${t.theme} (${t.severity} severity, ${t.frequency} mentions)`,
  );

  return {
    headline,
    targetAudience,
    positioningAngle,
    hooks,
    script30s,
    allowedClaims,
    claimsToAvoid,
    cta: `Inspect full ${title} specs and compare before you buy`,
    groundedPainPoints,
    sourceEvidenceIds: input.evidenceIds,
    trademarkRiskTerms,
    trademarkNotice: TRADEMARK_NOTICE,
  };
}

function extractNumber(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const n = Number.parseFloat(val);
    if (Number.isFinite(n)) return n;
  }
  if (val && typeof val === "object" && "value" in val) {
    return extractNumber((val as Record<string, unknown>).value);
  }
  return null;
}

function parseBillingModel(raw: unknown): MonidBillingModel {
  const s = typeof raw === "string" ? raw.toUpperCase() : "";
  if (
    s === "PER_CALL" ||
    s === "PER_RESULT" ||
    s === "PER_TOKEN" ||
    s === "PER_SECOND" ||
    s === "FREE"
  ) {
    return s;
  }
  return "UNKNOWN";
}

function looksLikeMediaUrl(
  url: string,
  modality: "image" | "voice" | "video",
): boolean {
  const lower = url.toLowerCase().split("?")[0] ?? "";
  if (modality === "image") {
    return /\.(png|jpe?g|webp|gif|avif)$/.test(lower);
  }
  if (modality === "voice") {
    return /\.(mp3|wav|ogg|m4a|aac|flac)$/.test(lower);
  }
  return /\.(mp4|webm|mov|m4v)$/.test(lower);
}

function findMediaPayload(
  obj: unknown,
  modality: "image" | "voice" | "video",
): { remoteUrl?: string; base64?: string; mimeType?: string } {
  const urlHints =
    modality === "image"
      ? ["image_url", "imageUrl", "img_url", "output_url", "url"]
      : modality === "voice"
        ? ["audio_url", "audioUrl", "voice_url", "output_url", "url"]
        : ["video_url", "videoUrl", "mp4_url", "output_url", "url"];
  const b64Hints = [
    "audio_base64",
    "image_base64",
    "b64_json",
    "base64",
    "audio",
    "data",
  ];

  // Prefer searching inside the provider payload body rather than Monid envelope metadata
  const rootCandidates: unknown[] = [];
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    const rec = obj as Record<string, unknown>;
    const providerResponse = rec.providerResponse as
      | Record<string, unknown>
      | undefined;
    if (providerResponse?.body !== undefined) {
      rootCandidates.push(providerResponse.body);
    }
    if (providerResponse?.data !== undefined) {
      rootCandidates.push(providerResponse.data);
    }
    if (rec.output !== undefined) rootCandidates.push(rec.output);
    if (rec.result !== undefined) rootCandidates.push(rec.result);
    if (rec.data !== undefined) rootCandidates.push(rec.data);
  }
  if (rootCandidates.length === 0) {
    rootCandidates.push(obj);
  }

  function searchRoot(
    root: unknown,
    strictKeyMatch: boolean,
  ): { remoteUrl?: string; base64?: string; mimeType?: string } | null {
    const visited = new Set<unknown>();

    function walk(node: unknown, depth: number): {
      remoteUrl?: string;
      base64?: string;
      mimeType?: string;
    } | null {
      if (!node || depth > 7) return null;
      if (typeof node === "string") {
        if (node.startsWith("data:")) {
          const match = node.match(/^data:([^;]+);base64,(.+)$/);
          if (match) {
            return { mimeType: match[1], base64: match[2] };
          }
        }
        if (
          !strictKeyMatch &&
          (node.startsWith("https://") || node.startsWith("http://")) &&
          looksLikeMediaUrl(node, modality)
        ) {
          return { remoteUrl: node };
        }
        return null;
      }
      if (typeof node !== "object" || visited.has(node)) return null;
      visited.add(node);

      if (Array.isArray(node)) {
        for (const item of node) {
          const found = walk(item, depth + 1);
          if (found) return found;
        }
        return null;
      }

      const rec = node as Record<string, unknown>;
      for (const key of urlHints) {
        const val = rec[key];
        if (
          typeof val === "string" &&
          (val.startsWith("https://") || val.startsWith("http://"))
        ) {
          return { remoteUrl: val };
        }
      }
      for (const key of b64Hints) {
        const val = rec[key];
        if (typeof val === "string" && val.length > 200) {
          if (val.startsWith("data:")) {
            const match = val.match(/^data:([^;]+);base64,(.+)$/);
            if (match) return { mimeType: match[1], base64: match[2] };
          } else if (/^[A-Za-z0-9+/=\s]+$/.test(val.slice(0, 128))) {
            return { base64: val };
          }
        }
      }

      for (const val of Object.values(rec)) {
        const found = walk(val, depth + 1);
        if (found) return found;
      }
      return null;
    }

    return walk(root, 0);
  }

  for (const root of rootCandidates) {
    const strictHit = searchRoot(root, true);
    if (strictHit) return strictHit;
  }
  for (const root of rootCandidates) {
    const extHit = searchRoot(root, false);
    if (extHit) return extHit;
  }
  return {};
}

function sanitizeFilenameSegment(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 64) || `asset_${crypto.randomUUID().slice(0, 8)}`;
}

function extFromMime(mime: string, fallbackExt: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes("png")) return "png";
  if (lower.includes("jpeg") || lower.includes("jpg")) return "jpg";
  if (lower.includes("webp")) return "webp";
  if (lower.includes("gif")) return "gif";
  if (lower.includes("avif")) return "avif";
  if (lower.includes("mpeg") || lower.includes("mp3")) return "mp3";
  if (lower.includes("wav")) return "wav";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("audio/mp4") || lower.includes("m4a")) return "m4a";
  if (lower.includes("quicktime")) return "mov";
  if (lower.includes("mp4")) return "mp4";
  if (lower.includes("webm")) return "webm";
  return fallbackExt.replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin";
}

function isNonMediaContentType(contentType: string): boolean {
  const lower = contentType.toLowerCase();
  return (
    lower.startsWith("text/html") ||
    lower.startsWith("application/json") ||
    lower.startsWith("text/plain") ||
    lower.startsWith("application/xml")
  );
}

async function persistMediaLocally(params: {
  assetId: string;
  remoteUrl?: string;
  base64?: string;
  mimeType?: string;
  defaultExt: string;
  defaultMime: string;
}): Promise<{ localUrl: string; mimeType: string } | null> {
  await fs.mkdir(GENERATED_DIR, { recursive: true });
  const safeId = sanitizeFilenameSegment(params.assetId);

  if (params.base64) {
    const mime = params.mimeType || params.defaultMime;
    const ext = extFromMime(mime, params.defaultExt);
    const filename = `${safeId}.${ext}`;
    const buffer = Buffer.from(params.base64, "base64");
    if (buffer.length === 0) return null;
    await fs.writeFile(path.join(GENERATED_DIR, filename), buffer);
    return { localUrl: `/generated/${filename}`, mimeType: mime };
  }

  if (params.remoteUrl) {
    const res = await fetch(params.remoteUrl, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const rawHeaderType = res.headers.get("content-type")?.split(";")[0]?.trim();
    if (rawHeaderType && isNonMediaContentType(rawHeaderType)) {
      return null;
    }
    const contentType = rawHeaderType || params.mimeType || params.defaultMime;
    const ext = extFromMime(contentType, params.defaultExt);
    const filename = `${safeId}.${ext}`;
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0) return null;
    await fs.writeFile(path.join(GENERATED_DIR, filename), Buffer.from(arrayBuf));
    return { localUrl: `/generated/${filename}`, mimeType: contentType };
  }

  return null;
}

async function monidFetch(
  apiKey: string,
  route: string,
  method: "GET" | "POST",
  body?: unknown,
  timeoutMs = 30_000,
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(`${MONID_BASE_URL}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

function buildMediaInputPayload(
  inspectData: Record<string, unknown>,
  modality: "image" | "voice" | "video",
  brief: AdBrief,
  skuTitle: string,
): Record<string, unknown> {
  const inputSchema =
    (inspectData.input as Record<string, unknown> | undefined) ?? {};
  const wrapper =
    inputSchema.body && typeof inputSchema.body === "object"
      ? "body"
      : inputSchema.queryParams && typeof inputSchema.queryParams === "object"
        ? "queryParams"
        : "body";

  const schemaProps =
    ((inputSchema[wrapper] as Record<string, unknown> | undefined)?.properties as
      | Record<string, unknown>
      | undefined) ?? {};

  const promptText =
    modality === "image"
      ? `Clean studio product lifestyle ad photo for ${skuTitle}. Visual focus: ${brief.headline}. High contrast, realistic lighting, no fake text overlays or badges.`
      : modality === "voice"
        ? brief.script30s.replace(/\[[^\]]+\]\s*/g, "")
        : `${brief.headline} ${brief.hooks[0]} ${brief.cta}`;

  const fields: Record<string, unknown> = {};
  const propKeys = Object.keys(schemaProps);

  if (modality === "image") {
    if (propKeys.includes("prompt") || propKeys.length === 0) {
      fields.prompt = promptText;
    } else if (propKeys.includes("text")) {
      fields.text = promptText;
    }
    if (propKeys.includes("aspect_ratio")) fields.aspect_ratio = "1:1";
  } else if (modality === "voice") {
    if (propKeys.includes("text") || propKeys.length === 0) {
      fields.text = promptText;
    } else if (propKeys.includes("prompt")) {
      fields.prompt = promptText;
    }
    if (propKeys.includes("voice_id")) fields.voice_id = "21m00Tcm4TlvDq8ikWAM";
  } else {
    if (propKeys.includes("script")) {
      fields.script = promptText;
    } else if (propKeys.includes("prompt")) {
      fields.prompt = promptText;
    } else if (propKeys.includes("text") || propKeys.length === 0) {
      fields.text = promptText;
    }
  }

  return { [wrapper]: fields };
}

async function generateSingleMediaAsset(
  config: MediaProviderConfig,
  brief: AdBrief,
  input: GenerateCreativeInput,
): Promise<{ asset: PersistedMediaAsset; receipt: MonidReceipt }> {
  const assetId = `${config.modality}_${crypto.randomUUID().slice(0, 10)}`;
  const startedAt = Date.now();
  const createdAt = new Date().toISOString();
  const apiKey = process.env.MONID_API_KEY;

  const makeFailure = (params: {
    status: MonidReceipt["status"];
    error: string;
    provider?: string;
    endpoint?: string;
    runId?: string;
    httpStatus?: number | null;
    estimatedCostUsd?: number;
    actualCostUsd?: number;
    billingModel?: MonidBillingModel;
  }): { asset: PersistedMediaAsset; receipt: MonidReceipt } => {
    const provider = params.provider ?? config.source;
    const endpoint = params.endpoint ?? `/${config.source}/generate`;
    const runId = params.runId ?? `failed_${assetId}`;
    const estimatedCostUsd = params.estimatedCostUsd ?? config.fallbackEstimateUsd;
    const actualCostUsd = params.actualCostUsd ?? 0;

    return {
      asset: {
        id: assetId,
        modality: config.modality,
        localUrl: "",
        mimeType: config.defaultMime,
        provider,
        endpoint,
        runId,
        estimatedCostUsd,
        actualCostUsd,
        status: "failed",
        createdAt,
        error: params.error,
      },
      receipt: {
        id: `rcpt_${crypto.randomUUID().slice(0, 8)}`,
        runId,
        source: config.source,
        provider,
        endpoint,
        status: params.status,
        providerHttpStatus: params.httpStatus ?? null,
        estimatedCostUsd,
        actualCostUsd,
        billingModel: params.billingModel ?? "PER_CALL",
        currency: "USD",
        elapsedMs: Date.now() - startedAt,
        itemCount: 0,
        cached: false,
        capturedAt: new Date().toISOString(),
        errorMessage: params.error,
        zeroBilledOnError: actualCostUsd === 0,
      },
    };
  };

  if (!apiKey) {
    return makeFailure({
      status: "FAILED",
      error: "MONID_API_KEY is not configured on the server.",
    });
  }

  const requiresExplicitConfirm =
    config.modality === "voice" || config.modality === "video";
  if (
    input.confirmedPaid === false ||
    (requiresExplicitConfirm && input.confirmedPaid !== true)
  ) {
    return makeFailure({
      status: "BLOCKED",
      error:
        "Paid media generation requires explicit user confirmation (confirmedPaid: true).",
    });
  }

  try {
    // 1. Discover matching provider/endpoint
    const discover = await monidFetch(apiKey, "/v1/discover", "POST", {
      query: config.discoverQuery,
      limit: 5,
    });

    if (discover.status === 402) {
      return makeFailure({
        status: "BLOCKED",
        httpStatus: 402,
        error:
          "Monid wallet balance is insufficient (HTTP 402). Top up wallet to generate paid media.",
      });
    }

    if (discover.status === 401 || discover.status === 403) {
      return makeFailure({
        status: "FAILED",
        httpStatus: discover.status,
        error: `Monid authentication failed during endpoint discovery (HTTP ${discover.status}).`,
      });
    }

    const candidates = Array.isArray(discover.data.results)
      ? (discover.data.results as Record<string, unknown>[])
      : Array.isArray(discover.data.endpoints)
        ? (discover.data.endpoints as Record<string, unknown>[])
        : [];

    const chosen =
      candidates.find((c) => {
        const p = String(c.provider ?? "").toLowerCase();
        return config.preferredProviders.some((pref) => p.includes(pref));
      }) ?? candidates[0];

    if (!chosen || typeof chosen.provider !== "string" || typeof chosen.endpoint !== "string") {
      return makeFailure({
        status: "PROVIDER_ERROR",
        httpStatus: discover.status,
        error: `No live Monid endpoint discovered for ${config.source} (${config.modality}).`,
      });
    }

    const provider = chosen.provider;
    const endpoint = chosen.endpoint;

    // 2. Inspect exact schema & pricing
    const inspect = await monidFetch(apiKey, "/v1/inspect", "POST", {
      provider,
      endpoint,
    });

    if (inspect.status === 402) {
      return makeFailure({
        status: "BLOCKED",
        provider,
        endpoint,
        httpStatus: 402,
        error:
          "Monid wallet balance is insufficient (HTTP 402). Top up wallet to generate paid media.",
      });
    }

    const priceObj = inspect.data.price as Record<string, unknown> | undefined;
    const estimatedCostUsd =
      extractNumber(priceObj?.amount) ??
      extractNumber(inspect.data.estimatedCost) ??
      config.fallbackEstimateUsd;
    const billingModel = parseBillingModel(
      priceObj?.billingModel ?? inspect.data.billingModel,
    );

    if (estimatedCostUsd > input.maxCostUsd) {
      return makeFailure({
        status: "BLOCKED",
        provider,
        endpoint,
        estimatedCostUsd,
        billingModel,
        error: `Estimated cost ($${estimatedCostUsd.toFixed(4)}) exceeds maxCost cap ($${input.maxCostUsd.toFixed(4)}).`,
      });
    }

    // 3. Run with maxCost guard
    const runInput = buildMediaInputPayload(
      inspect.data,
      config.modality,
      brief,
      input.skuTitle,
    );

    const runRes = await monidFetch(
      apiKey,
      "/v1/run",
      "POST",
      {
        provider,
        endpoint,
        input: runInput,
        maxCost: input.maxCostUsd,
      },
      60_000,
    );

    const runId =
      typeof runRes.data.runId === "string"
        ? runRes.data.runId
        : typeof runRes.data.id === "string"
          ? runRes.data.id
          : `run_${assetId}`;

    if (runRes.status === 402) {
      return makeFailure({
        status: "BLOCKED",
        provider,
        endpoint,
        runId,
        httpStatus: 402,
        estimatedCostUsd,
        actualCostUsd: 0,
        billingModel,
        error: "Monid wallet balance is insufficient (HTTP 402). Top up wallet to generate paid media.",
      });
    }

    if (!runRes.ok && runRes.status !== 202) {
      return makeFailure({
        status: "PROVIDER_ERROR",
        provider,
        endpoint,
        runId,
        httpStatus: runRes.status,
        estimatedCostUsd,
        actualCostUsd: extractNumber(runRes.data.actualCost) ?? 0,
        billingModel,
        error:
          typeof runRes.data.error === "string"
            ? runRes.data.error
            : `Monid run failed with HTTP ${runRes.status}.`,
      });
    }

    let finalData = runRes.data;

    // 4. Bounded polling if async 202 or RUNNING/CREATED
    const initialStatus = String(finalData.status ?? "").toUpperCase();
    if (
      runRes.status === 202 ||
      initialStatus === "CREATED" ||
      initialStatus === "RUNNING"
    ) {
      const maxPolls = 12;
      for (let attempt = 0; attempt < maxPolls; attempt++) {
        await new Promise((resolve) =>
          setTimeout(resolve, Math.min(2000 + attempt * 1000, 6000)),
        );
        const poll = await monidFetch(apiKey, `/v1/runs/${runId}`, "GET");
        if (poll.ok) {
          finalData = poll.data;
          const st = String(finalData.status ?? "").toUpperCase();
          if (
            st === "COMPLETED" ||
            st === "FAILED" ||
            st === "BLOCKED" ||
            st === "TIMEOUT"
          ) {
            break;
          }
        } else if (poll.status >= 400 && poll.status < 500) {
          finalData = {
            ...poll.data,
            status: poll.status === 402 ? "BLOCKED" : "FAILED",
          };
          break;
        }
      }
    }

    const finalStatus = String(finalData.status ?? "COMPLETED").toUpperCase();
    const providerResponse =
      (finalData.providerResponse as Record<string, unknown> | undefined) ?? {};
    const providerHttpStatus =
      typeof providerResponse.httpStatus === "number"
        ? providerResponse.httpStatus
        : runRes.status;
    const actualCostUsd =
      extractNumber(finalData.actualCost) ??
      extractNumber(finalData.cost) ??
      extractNumber(finalData.settledCost) ??
      0;

    if (finalStatus === "RUNNING" || finalStatus === "CREATED") {
      return makeFailure({
        status: "TIMEOUT",
        provider,
        endpoint,
        runId,
        httpStatus: providerHttpStatus,
        estimatedCostUsd,
        actualCostUsd,
        billingModel,
        error: `Provider run (${runId}) did not finish within the polling window (last status: ${finalStatus}).`,
      });
    }

    if (
      finalStatus === "FAILED" ||
      finalStatus === "BLOCKED" ||
      finalStatus === "TIMEOUT" ||
      (providerHttpStatus && providerHttpStatus >= 400)
    ) {
      return makeFailure({
        status:
          finalStatus === "BLOCKED"
            ? "BLOCKED"
            : finalStatus === "TIMEOUT"
              ? "TIMEOUT"
              : "PROVIDER_ERROR",
        provider,
        endpoint,
        runId,
        httpStatus: providerHttpStatus,
        estimatedCostUsd,
        actualCostUsd,
        billingModel,
        error:
          typeof finalData.error === "string"
            ? finalData.error
            : `Provider returned status ${finalStatus} (HTTP ${providerHttpStatus}).`,
      });
    }

    // 5. Extract & immediately persist media locally to public/generated/
    const media = findMediaPayload(finalData, config.modality);
    const persisted = await persistMediaLocally({
      assetId,
      remoteUrl: media.remoteUrl,
      base64: media.base64,
      mimeType: media.mimeType,
      defaultExt: config.defaultExt,
      defaultMime: config.defaultMime,
    });

    if (!persisted) {
      return makeFailure({
        status: "PROVIDER_ERROR",
        provider,
        endpoint,
        runId,
        httpStatus: providerHttpStatus,
        estimatedCostUsd,
        actualCostUsd,
        billingModel,
        error: `Provider completed but returned no downloadable ${config.modality} payload.`,
      });
    }

    return {
      asset: {
        id: assetId,
        modality: config.modality,
        localUrl: persisted.localUrl,
        remoteUrl: media.remoteUrl,
        mimeType: persisted.mimeType,
        provider,
        endpoint,
        runId,
        estimatedCostUsd,
        actualCostUsd,
        status: "ready",
        createdAt,
      },
      receipt: {
        id: `rcpt_${crypto.randomUUID().slice(0, 8)}`,
        runId,
        source: config.source,
        provider,
        endpoint,
        status: "COMPLETED",
        providerHttpStatus,
        estimatedCostUsd,
        actualCostUsd,
        billingModel,
        currency: "USD",
        elapsedMs: Date.now() - startedAt,
        itemCount: 1,
        cached: false,
        capturedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return makeFailure({
      status: isTimeout ? "TIMEOUT" : "FAILED",
      error:
        err instanceof Error
          ? err.message
          : `Failed generating ${config.modality} via Monid.`,
    });
  }
}

export async function generateCreativePack(
  input: GenerateCreativeInput,
): Promise<CreativePack> {
  const brief = buildGroundedAdBrief(input);

  const passedEconomicsGate =
    typeof input.marginPct === "number" &&
    Number.isFinite(input.marginPct) &&
    input.marginPct > 0;

  let economicsWarning: string | undefined;
  if (input.marginPct === null || !Number.isFinite(input.marginPct)) {
    economicsWarning =
      "Contribution margin has not been verified yet. Run the Margin Simulator before spending on paid media.";
  } else if (input.marginPct <= 0) {
    economicsWarning = `Economics Gate Warning: Current contribution margin is ${input.marginPct.toFixed(1)}%. Fix unit economics before scaling paid ads.`;
  } else if (input.marginPct < 15) {
    economicsWarning = `Thin margin (${input.marginPct.toFixed(1)}%). Keep ad CPA tight and stress-test downside scenarios before launching.`;
  }

  const receipts: MonidReceipt[] = [];
  const requestedMedia = Array.from(
    new Set(
      input.modalities.filter(
        (m): m is "image" | "voice" | "video" =>
          m === "image" || m === "voice" || m === "video",
      ),
    ),
  );

  const results = await Promise.all(
    requestedMedia.map((modality) =>
      generateSingleMediaAsset(MEDIA_CONFIGS[modality], brief, input),
    ),
  );

  let image: PersistedMediaAsset | undefined;
  let voice: PersistedMediaAsset | undefined;
  let video: PersistedMediaAsset | undefined;

  for (const res of results) {
    receipts.push(res.receipt);
    if (res.asset.modality === "image") image = res.asset;
    if (res.asset.modality === "voice") voice = res.asset;
    if (res.asset.modality === "video") video = res.asset;
  }

  return {
    id: `cp_${crypto.randomUUID().slice(0, 10)}`,
    skuId: input.skuId,
    skuTitle: input.skuTitle,
    niche: input.niche,
    passedEconomicsGate,
    economicsWarning,
    marginPctAtCreation: input.marginPct,
    brief,
    image,
    voice,
    video,
    receipts,
    createdAt: new Date().toISOString(),
  };
}
