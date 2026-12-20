import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import http from "node:http";
import https from "node:https";
import { validateProviderFields } from "../monid/schema.mjs";
import { workspaceDirectory } from "../security/workspace.mjs";
import { redactSecretText, sanitizeHttpUrl } from "../safe-url.mjs";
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
  endpoint: string;
  defaultExt: string;
  defaultMime: string;
  fallbackEstimateUsd: number;
}

const MEDIA_CONFIGS: Record<"image" | "voice" | "video", MediaProviderConfig> = {
  image: {
    modality: "image",
    source: "minimax",
    discoverQuery: "minimax image generation",
    endpoint: "/v1/image_generation",
    defaultExt: "png",
    defaultMime: "image/png",
    fallbackEstimateUsd: 0.0035,
  },
  voice: {
    modality: "voice",
    source: "elevenlabs",
    discoverQuery: "elevenlabs text to speech voiceover",
    endpoint: "/text-to-speech",
    defaultExt: "mp3",
    defaultMime: "audio/mpeg",
    fallbackEstimateUsd: 0.03,
  },
  video: {
    modality: "video",
    source: "heygen",
    discoverQuery: "heygen video 1 text to video generation",
    endpoint: "/v1/video/heygen-video-1-t2v",
    defaultExt: "mp4",
    defaultMime: "video/mp4",
    fallbackEstimateUsd: 0.10,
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
  if (typeof val === "number" && Number.isFinite(val) && val >= 0) return val;
  if (typeof val === "string") {
    const n = Number.parseFloat(val);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  if (val && typeof val === "object" && "value" in val) {
    return extractNumber((val as Record<string, unknown>).value);
  }
  return null;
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

export function findMediaPayload(
  obj: unknown,
  modality: "image" | "voice" | "video",
): { remoteUrl?: string; base64?: string; mimeType?: string } {
  const urlHints =
    modality === "image"
      ? ["image_url", "image_urls", "imageUrl", "img_url", "output_url", "url"]
      : modality === "voice"
        ? ["audio_url", "audioUrl", "voice_url", "download_link", "output_url", "url"]
        : ["video_url", "videoUrl", "mp4_url", "download_link", "output_url", "url"];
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
        const value = rec[key];
        const val = Array.isArray(value) ? value[0] : value;
        if (typeof val === "string" && (val.startsWith("https://") || val.startsWith("http://"))) return { remoteUrl: val };
      }
      for (const key of b64Hints) {
        const value = rec[key];
        const val = Array.isArray(value) ? value[0] : value;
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

const MEDIA_MIME = /^(?:image\/(?:png|jpeg|webp|gif|avif)|audio\/(?:mpeg|wav|ogg|mp4|webm|aac|flac)|video\/(?:mp4|webm|quicktime))$/i;
const MAX_MEDIA_BYTES = 24 * 1024 * 1024;

export function isValidMediaPayload(buffer: Buffer, mime: string, expectedMime: string): boolean {
  if (!MEDIA_MIME.test(mime) || mime.split("/")[0] !== expectedMime.split("/")[0]) return false;
  if (!buffer.length || buffer.length > MAX_MEDIA_BYTES) return false;
  const ascii = buffer.subarray(0, 16).toString("ascii");
  switch (mime.toLowerCase()) {
    case "image/png": return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case "image/jpeg": return buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
    case "image/gif": return ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a");
    case "image/webp": return ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP";
    case "audio/wav": return ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WAVE";
    case "audio/ogg": return ascii.startsWith("OggS");
    case "audio/flac": return ascii.startsWith("fLaC");
    case "audio/mpeg": return ascii.startsWith("ID3") || (buffer[0] === 255 && (buffer[1] & 224) === 224);
    case "audio/aac": return buffer[0] === 255 && (buffer[1] & 240) === 240;
    case "audio/webm": case "video/webm": return buffer.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163]));
    default: return ascii.slice(4, 8) === "ftyp";
  }
}

function isPublicAddress(address: string): boolean {
  if (isIP(address) === 6) return /^[23]/i.test(address) && !/^2001:db8:/i.test(address);
  if (isIP(address) !== 4) return false;
  const [a, b] = address.split(".").map(Number);
  return a !== 0 && a !== 10 && a !== 127 && a < 224 && !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b <= 31) && !(a === 192 && b === 168) && !(a === 100 && b >= 64 && b <= 127) && !(a === 198 && (b === 18 || b === 19));
}

async function fetchMedia(remoteUrl: string): Promise<Response | null> {
  let current = sanitizeHttpUrl(remoteUrl);
  for (let attempt = 0; current && attempt < 4; attempt++) {
    const url = new URL(current);
    if (url.port && url.port !== "80" && url.port !== "443") return null;
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const addresses = await lookup(host, { all: true });
    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) return null;
    const pinned = addresses[0];
    const transport = url.protocol === "https:" ? https : http;
    const res = await new Promise<Response>((resolve,reject)=>{
      const request=transport.get(url,{lookup:(_host,options,callback)=>{if(options.all){callback(null,[pinned]);}else callback(null,pinned.address,pinned.family);},signal:AbortSignal.timeout(30000)}, incoming=>{
        const chunks:Buffer[]=[];let size=0;
        incoming.on("data",chunk=>{size+=chunk.length;if(size>MAX_MEDIA_BYTES){incoming.destroy(new Error("Media too large"));return;}chunks.push(chunk);});
        incoming.on("error",reject);incoming.on("end",()=>{const headers=new Headers();for(const [key,value] of Object.entries(incoming.headers))if(typeof value==="string")headers.set(key,value);const status=incoming.statusCode??502;resolve(new Response(status===204||status===304?null:new Uint8Array(Buffer.concat(chunks)),{status,headers}));});
      });request.on("error",reject);
    });
    if (res.status >= 300 && res.status < 400) { const location=res.headers.get("location");current=location?sanitizeHttpUrl(new URL(location,url).href):undefined;continue; }
    return res;
  }
  return null;
}

async function persistMediaLocally(params: {
  assetId: string;
  remoteUrl?: string;
  base64?: string;
  mimeType?: string;
  defaultExt: string;
  defaultMime: string;
}): Promise<{ localUrl: string; mimeType: string } | null> {
  let mime = params.mimeType || params.defaultMime;
  let buffer: Buffer;
  if (params.base64) {
    if (params.base64.length > MAX_MEDIA_BYTES * 1.4) return null;
    buffer = Buffer.from(params.base64, "base64");
  } else if (params.remoteUrl) {
    const res = await fetchMedia(params.remoteUrl).catch(() => null);
    if (!res?.ok || !res.body) return null;
    const header = res.headers.get("content-type")?.split(";")[0]?.trim();
    if (header && header !== "application/octet-stream") mime = header;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_MEDIA_BYTES) return null;
        chunks.push(value);
      }
    } finally { await reader.cancel().catch(() => {}); }
    buffer = Buffer.concat(chunks);
  } else return null;
  if (!isValidMediaPayload(buffer, mime, params.defaultMime) && params.defaultMime.startsWith("image/") && !params.mimeType) {
    const detected = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"].find(candidate => isValidMediaPayload(buffer, candidate, params.defaultMime));
    if (detected) mime = detected;
  }
  if (!isValidMediaPayload(buffer, mime, params.defaultMime)) return null;
  const filename = `${sanitizeFilenameSegment(params.assetId)}.${extFromMime(mime, params.defaultExt)}`;
  const directory=path.join(workspaceDirectory(),"media");
  await fs.mkdir(directory,{recursive:true});
  await fs.writeFile(path.join(directory,filename),buffer,{mode:0o600});
  return {localUrl:`/api/media/${filename}`,mimeType:mime};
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

export function buildMediaInputPayload(
  inspectData: Record<string, unknown>,
  modality: "image" | "voice" | "video",
  brief: AdBrief,
  skuTitle: string,
): Record<string, unknown> {
  const input = (inspectData.input ?? inspectData.inputSchema ?? {}) as Record<string, unknown>;
  if (!input.body && input.queryParams) throw new Error("Unexpected media input wrapper");
  // These exact request shapes were verified against live Monid inspect responses.
  if (modality === "image") return { body: {
    model: "image-01", prompt: `Pure commercial product photography of ${skuTitle.split("|")[0].split(",")[0].trim()} in a modern minimal home setting, soft natural studio lighting, shallow depth of field, crisp focus, high-end editorial lifestyle photograph, completely clean image with zero text, no words, no letters, no typography, no logos, no badges, no watermarks.`.slice(0,1500),
    aspect_ratio: "1:1", response_format: "base64", n: 1,
  } };
  if (modality === "voice") return { body: {
    text: brief.script30s.replace(/\[[^\]]+\]\s*/g, "").slice(0,5000),
    model_id: "eleven_flash_v2_5", voice_id: process.env.TRENDFORGE_VOICE_ID || "21m00Tcm4TlvDq8ikWAM",
  } };
  return { body: {
    prompt: `Five-second vertical commercial b-roll footage showing ${skuTitle.split("|")[0].split(",")[0].trim()} in real-world use in a bright modern home. Natural daylight, smooth handheld camera motion, shallow depth of field. Pure visual footage with zero text, no captions, no subtitles, no logos, no watermarks, no music.`.slice(0,16000),
    resolution: "480p", duration: 5, aspect_ratio: "9:16", prompt_enhancement: "disabled",
  } };
}

export function estimateMediaCost(price: Record<string, unknown>, fields: Record<string, unknown>, modality: "image" | "voice" | "video"): number | null {
  const variants = Array.isArray(price.variants) ? price.variants : Array.isArray(price.tiers) ? price.tiers : [];
  const matches = variants.find((variant: Record<string, unknown>) => Object.entries((variant.when ?? {}) as Record<string, unknown>).every(([key,value]) => fields[key] === value));
  const rate = (matches?.price ?? price) as Record<string, unknown>;
  const amount = extractNumber(rate.amount);
  if (amount === null || amount < 0 || (variants.length && !matches)) return null;
  const units = modality === "voice" ? String(fields.text ?? "").length : modality === "video" ? Number(fields.duration) : Number(fields.n ?? 1);
  const per = extractNumber(rate.per) ?? 1;
  if (!Number.isFinite(units) || units <= 0 || per <= 0) return null;
  return Math.ceil(amount * units / per * 1e6) / 1e6;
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
  let dispatched = false;
  let chargedRunId: string | undefined;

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
    const runId = params.runId ?? chargedRunId ?? `failed_${assetId}`;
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
        error: redactSecretText(params.error, [apiKey, process.env.THESYS_API_KEY]),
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
        errorMessage: redactSecretText(params.error, [apiKey, process.env.THESYS_API_KEY]),
        zeroBilledOnError: !dispatched,
        reconciliationStatus: !dispatched ? "zero_on_error" : "unreconciled",
      },
    };
  };

  if (input.confirmedPaid !== true) {
    return makeFailure({ status: "BLOCKED", error: "Paid media generation requires explicit user confirmation (confirmedPaid: true)." });
  }
  if (!apiKey) {
    return makeFailure({ status: "FAILED", error: "MONID_API_KEY is not configured on the server." });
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
        return p === config.source && (c.endpoint ?? c.path) === config.endpoint;
      });

    if (!chosen || typeof chosen.provider !== "string" || typeof chosen.endpoint !== "string") {
      return makeFailure({
        status: "PROVIDER_ERROR",
        httpStatus: discover.status,
        error: `No live Monid endpoint discovered for ${config.source} (${config.modality}).`,
      });
    }

    const provider = chosen.provider;
    const endpoint = config.endpoint;

    // 2. Inspect exact schema & pricing
    const inspect = await monidFetch(apiKey, "/v1/inspect", "POST", {
      provider,
      endpoint,
    });

    if (!inspect.ok) {
      return makeFailure({
        status: inspect.status === 402 ? "BLOCKED" : "PROVIDER_ERROR",
        provider,
        endpoint,
        httpStatus: inspect.status,
        error:
          `Monid endpoint inspection failed (HTTP ${inspect.status}).`,
      });
    }

    const inspection = (inspect.data.data && typeof inspect.data.data === "object" ? inspect.data.data : inspect.data) as Record<string, unknown>;
    const priceObj = (inspection.price ?? inspection.pricing ?? {}) as Record<string, unknown>;
    const billingModel: MonidBillingModel = config.modality === "image" ? "PER_RESULT" : config.modality === "voice" ? "PER_TOKEN" : "PER_SECOND";

    // 3. Run with maxCost guard
    const runInput = buildMediaInputPayload(
      inspection,
      config.modality,
      brief,
      input.skuTitle,
    );

    const actualWrapper = Object.keys(runInput)[0];
    const fields = runInput[actualWrapper] as Record<string, unknown>;
    const schema = ((inspection.input ?? inspection.inputSchema) as Record<string, unknown> | undefined)?.[actualWrapper] as Record<string, unknown> | undefined;
    const liveEstimate = estimateMediaCost(priceObj, fields, config.modality);
    const estimatedCostUsd = liveEstimate ?? config.fallbackEstimateUsd;
    if (liveEstimate === null || liveEstimate > input.maxCostUsd) return makeFailure({ status:"BLOCKED", provider, endpoint, estimatedCostUsd, billingModel, error:liveEstimate===null?"Unable to reconcile provider price before dispatch.":"Live estimate exceeds the media budget." });
    const missing = (Array.isArray(schema?.required) ? schema.required : []).filter((key) => typeof key === "string" && fields[key] === undefined);
    const invalid=validateProviderFields(schema,fields);
    if (missing.length || invalid.length) return makeFailure({ status: "BLOCKED", provider, endpoint, estimatedCostUsd, billingModel, error: `Media schema validation failed: ${[...missing,...invalid].join(", ")}` });

    dispatched = true;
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

    chargedRunId = runId;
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
        const poll = await monidFetch(apiKey, `/v1/runs/${encodeURIComponent(runId)}`, "GET");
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

    if (String(finalData.status ?? "COMPLETED").toUpperCase() === "COMPLETED" && !findMediaPayload(finalData, config.modality).base64 && !findMediaPayload(finalData, config.modality).remoteUrl) {
      const retained = await monidFetch(apiKey, `/v1/runs/${encodeURIComponent(runId)}`, "GET");
      if (retained.ok && retained.data.runId === runId && retained.data.provider === provider && retained.data.endpoint === endpoint) finalData = retained.data;
    }

    const finalStatus = String(finalData.status ?? "COMPLETED").toUpperCase();
    const providerResponse =
      (finalData.providerResponse as Record<string, unknown> | undefined) ?? {};
    const providerHttpStatus =
      typeof providerResponse.httpStatus === "number"
        ? providerResponse.httpStatus
        : runRes.status;
    const observedCost = extractNumber(finalData.settledCost) ?? extractNumber(finalData.actualCost) ?? extractNumber(finalData.cost);
    const actualCostUsd = observedCost ?? 0;
    const settlementMarker = String(finalData.billingStatus ?? finalData.settlementStatus ?? "").toUpperCase();
    const reconciled = observedCost !== null && !/UNSETTLED|UNRESOLVED|PENDING/.test(settlementMarker);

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
      finalStatus !== "COMPLETED" ||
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

    // Persist the actual media asset to the private workspace.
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
        reconciliationStatus: reconciled ? "settled" : "unreconciled",
      },
    };
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return makeFailure({
      status: isTimeout ? "TIMEOUT" : "FAILED",
      error: `Failed generating ${config.modality} via Monid.`,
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

  const totalWeight = requestedMedia.reduce((sum, modality) => sum + MEDIA_CONFIGS[modality].fallbackEstimateUsd, 0);
  const results = await Promise.all(requestedMedia.map((modality) => {
    const budget = Math.floor(input.maxCostUsd * MEDIA_CONFIGS[modality].fallbackEstimateUsd / totalWeight * 1e6) / 1e6;
    return generateSingleMediaAsset(MEDIA_CONFIGS[modality], brief, { ...input, maxCostUsd: budget });
  }));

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


/** Recover an already billed Monid output without submitting a new /run. */
export async function recoverCreativeAsset(original: MonidReceipt, modality: "image" | "voice" | "video"): Promise<{asset: PersistedMediaAsset; receipt: MonidReceipt}> {
  const config = MEDIA_CONFIGS[modality]; const key = process.env.MONID_API_KEY;
  if (!key || original.source !== config.source || original.provider !== config.source || original.endpoint !== config.endpoint) throw new Error("Run does not belong to the requested media provider.");
  const result = await monidFetch(key, `/v1/runs/${encodeURIComponent(original.runId)}`, "GET");
  const raw = result.data;
  if (!result.ok || raw.runId !== original.runId || raw.provider !== original.provider || raw.endpoint !== original.endpoint || raw.status !== "COMPLETED") throw new Error("Retained provider output is not complete yet.");
  const media = findMediaPayload(raw, modality);
  const persisted = await persistMediaLocally({assetId:`${modality}_${original.runId}`, ...media, defaultExt:config.defaultExt, defaultMime:config.defaultMime});
  if (!persisted) throw new Error("Retained media was unavailable or failed format validation.");
  const observedCost=extractNumber(raw.settledCost)??extractNumber(raw.actualCost)??extractNumber(raw.cost);const actualCostUsd=observedCost??0;
  const receipt:MonidReceipt={...original,id:`rcpt_${crypto.randomUUID().slice(0,8)}`,status:"COMPLETED",actualCostUsd,reconciliationStatus:observedCost===null?"unreconciled":"settled",errorMessage:undefined,zeroBilledOnError:false,itemCount:1,capturedAt: new Date().toISOString(),cached:false};
  return {asset:{id:`${modality}_${original.runId}`,modality,localUrl:persisted.localUrl,mimeType:persisted.mimeType,provider:original.provider,endpoint:original.endpoint,runId:original.runId,estimatedCostUsd:original.estimatedCostUsd,actualCostUsd,status:"ready",createdAt:receipt.capturedAt},receipt};
}
