import { protectedApi, requestBudget } from "@/lib/security/api-access";
import { isDemoWorkspace, workspaceId } from "@/lib/security/workspace.mjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { generateCreativePack } from "@/lib/creative/generator";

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

async function handlePOST(req: Request) {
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

  if (isDemoWorkspace(workspaceId()) && parsed.data.modalities.some((m) => m !== "brief")) {
    return NextResponse.json(
      {
        error: {
          message:
            "Judge Sandbox includes unlimited free Grounded Ad Briefs. Paid MiniMax/ElevenLabs/HeyGen media generation requires Owner Passcode Unlock to protect the live Monid wallet.",
        },
      },
      { status: 403 },
    );
  }

  const pack = await generateCreativePack(parsed.data);
  return NextResponse.json(pack, { status: 200 });
}

export const POST = protectedApi(handlePOST, {route:"creative",requests:20,budget:body=>body.confirmedPaid===true && Array.isArray(body.modalities) && body.modalities.some(m=>m!=="brief")?requestBudget(body,0.5):0,receiptResponse:true});
