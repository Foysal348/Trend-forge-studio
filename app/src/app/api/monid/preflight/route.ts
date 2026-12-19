import { protectedApi } from "@/lib/security/api-access";
import { NextRequest, NextResponse } from "next/server";
import type {
  MonidPreflightItem,
  SourcePlatform,
} from "@/types/trendforge";
import {
  buildCompositeCacheKey,
  getCacheEntry,
  setCacheEntry,
} from "@/lib/monid/cache";
import {
  inspectEndpoint,
  MONID_DATA_ENDPOINTS,
  MONID_MEDIA_ENDPOINTS,
  type EndpointSpec,
} from "@/lib/monid/client";

type PreflightSource = SourcePlatform | "minimax" | "elevenlabs" | "heygen";

const DEFAULT_DATA_SOURCES: SourcePlatform[] = [
  "tiktok_shop",
  "amazon",
  "1688",
  "reddit",
];

const MEDIA_SOURCES: Array<"minimax" | "elevenlabs" | "heygen"> = [
  "minimax",
  "elevenlabs",
  "heygen",
];

const PREFLIGHT_CACHE_TTL_SEC = 300;

function getSpecForSource(source: PreflightSource): EndpointSpec | null {
  if (Object.hasOwn(MONID_DATA_ENDPOINTS, source)) {
    return MONID_DATA_ENDPOINTS[source as SourcePlatform];
  }
  if (Object.hasOwn(MONID_MEDIA_ENDPOINTS, source)) {
    return MONID_MEDIA_ENDPOINTS[
      source as "minimax" | "elevenlabs" | "heygen"
    ];
  }
  return null;
}

async function handlePOST(req: NextRequest) {
  try {
    let body: {
      sources?: PreflightSource[];
      includeMedia?: boolean;
      forceRefresh?: boolean;
    } = {};

    try {
      body = (await req.json()) as typeof body;
    } catch {
      // Allow empty POST body
    }

    const requestedSources: PreflightSource[] =
      Array.isArray(body.sources) && body.sources.length > 0
        ? Array.from(new Set(body.sources))
        : body.includeMedia
          ? [...DEFAULT_DATA_SOURCES, ...MEDIA_SOURCES]
          : DEFAULT_DATA_SOURCES;

    const specs = requestedSources
      .map((s) => getSpecForSource(s))
      .filter((s): s is EndpointSpec => s !== null);

    const forceRefresh = Boolean(body.forceRefresh);

    const items = await Promise.all(
      specs.map(async (spec): Promise<MonidPreflightItem> => {
        const cacheKey = buildCompositeCacheKey({
          provider: spec.provider,
          endpoint: spec.endpoint,
          query: "__preflight_inspect__",
          region: "GLOBAL",
          currency: "USD",
        });

        if (!forceRefresh) {
          const cached = await getCacheEntry<MonidPreflightItem>(cacheKey);
          if (cached && cached.freshness === "cached") {
            return cached.entry.payload;
          }
        }

        const inspected = await inspectEndpoint(
          spec.provider,
          spec.endpoint,
          spec.source
        );
        await setCacheEntry(cacheKey, inspected, PREFLIGHT_CACHE_TTL_SEC);
        return inspected;
      })
    );

    const totalEstimatedCostUsd = Number(
      items.reduce((sum, item) => sum + item.estimatedCostUsd, 0).toFixed(6)
    );

    return NextResponse.json({
      items,
      totalEstimatedCostUsd,
    });
  } catch {
    const message =
      "Failed to run Monid preflight";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const POST = protectedApi(handlePOST, {route:"preflight",requests:100});
