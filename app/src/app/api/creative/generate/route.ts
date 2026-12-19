import { NextResponse } from "next/server";
import { z } from "zod";
import { generateCreativePack } from "@/lib/creative/generator";
import {
  checkPublicSpendGuard,
  extractClientIp,
  recordGlobalSpend,
} from "@/lib/security/rate-limit";

export const runtime = "nodejs";

const PainThemeSchema = z.object({
  id: z.string(),
  theme: z.string(),
  frequency: z.number().finite().min(0),
  severity: z.enum(["high", "medium", "low"]),
  quotes: z.array(z.string()).default([]),
  sourceUrls: z.array(z.string()).default([]),
});

const CreativeRequestSchema = z.object({
  skuId: z.string().trim().min(1),
  skuTitle: z.string().trim().min(1),
  niche: z.string().trim().min(1),
  marginPct: z.number().finite().nullable().default(null),
  painThemes: z.array(PainThemeSchema).default([]),
  evidenceIds: z.array(z.string()).default([]),
  modalities: z
    .array(z.enum(["brief", "image", "voice", "video"]))
    .min(1)
    .default(["brief"]),
  maxCostUsd: z.number().finite().positive().max(25).default(0.5),
  confirmedPaid: z.boolean().optional(),
  sellingPoints: z.array(z.string()).optional(),
});

export async function POST(req: Request) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body for creative generation." },
      { status: 400 },
    );
  }

  const parsed = CreativeRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid creative generation parameters.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const hasPaidModality = parsed.data.modalities.some((m) => m !== "brief");
  if (hasPaidModality && parsed.data.confirmedPaid === true) {
    const guard = checkPublicSpendGuard({
      ip: extractClientIp(req),
      routeKey: "creative_paid",
      maxPerWindow: 6,
      estimatedSpendUsd: Math.min(parsed.data.maxCostUsd, 0.25),
    });
    if (!guard.allowed) {
      return NextResponse.json(
        { error: { message: guard.reason ?? "Paid creative rate limit exceeded." } },
        {
          status: guard.status,
          headers: guard.retryAfterSec
            ? { "Retry-After": String(guard.retryAfterSec) }
            : undefined,
        }
      );
    }
  }

  const pack = await generateCreativePack(parsed.data);
  const settledUsd = (pack.receipts ?? []).reduce(
    (sum, r) => sum + (Number.isFinite(r.actualCostUsd) ? r.actualCostUsd : 0),
    0
  );
  recordGlobalSpend(settledUsd);
  return NextResponse.json(pack, { status: 200 });
}
