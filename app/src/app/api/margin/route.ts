import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateMargin } from "@/lib/margin/engine";

export const runtime = "nodejs";

const ValueOriginSchema = z.enum([
  "observed",
  "user_assumption",
  "estimated",
  "unknown",
]);

const MarginInputSchema = z.object({
  skuId: z.string().optional(),
  skuTitle: z.string().optional(),
  sellingPriceUsd: z.number().finite(),
  supplierUnitCostUsd: z.number().finite().min(0),
  moq: z.number().finite().min(0),
  freightPerUnitUsd: z.number().finite().min(0),
  dutyRatePct: z.number().finite().min(0).max(200),
  prepPerUnitUsd: z.number().finite().min(0),
  marketplaceFeePct: z.number().finite().min(0).max(100),
  paymentFeePct: z.number().finite().min(0).max(100),
  adCpaUsd: z.number().finite().min(0),
  returnRatePct: z.number().finite().min(0).max(100),
  otherCostPerUnitUsd: z.number().finite().min(0).optional(),
  origins: z.record(z.string(), ValueOriginSchema).optional(),
});

export async function POST(req: Request) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body for margin calculation." },
      { status: 400 },
    );
  }

  const parsed = MarginInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid margin input parameters.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const output = calculateMargin(parsed.data);
  return NextResponse.json(output, { status: 200 });
}
