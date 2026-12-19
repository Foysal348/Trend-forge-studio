import { protectedApi } from "@/lib/security/api-access";
import { NextResponse } from "next/server";
import { MarginInputSchema } from "@/lib/margin/schema";
import { calculateMargin } from "@/lib/margin/engine";

export const runtime = "nodejs";

async function handlePOST(req: Request) {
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

export const POST = protectedApi(handlePOST, {route:"margin",requests:1200});
