import { protectedApi } from "@/lib/security/api-access";
import { NextRequest, NextResponse } from "next/server";
import { getRunRecord } from "@/lib/monid/cache";
import { pollRun } from "@/lib/monid/client";

async function handleGET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const runId = typeof id === "string" ? id.trim() : "";

    if (!runId) {
      return NextResponse.json(
        { error: "Missing required run id parameter" },
        { status: 400 }
      );
    }

    const queryProvider = req.nextUrl.searchParams.get("provider")?.trim() || undefined;
    const queryEndpoint = req.nextUrl.searchParams.get("endpoint")?.trim() || undefined;
    const persisted = await getRunRecord(runId);

    if (!persisted) return NextResponse.json({ error: "Run not found" }, { status: 404 });

    // monid#263: Pass expected provider/endpoint metadata so pollRun enforces ownership & target match
    const expectedProvider = queryProvider ?? persisted?.provider;
    const expectedEndpoint = queryEndpoint ?? persisted?.endpoint;

    const result = await pollRun(runId, {
      singleCheck: true,
      expectedProvider,
      expectedEndpoint,
    });
    return NextResponse.json({
      receipt: result.receipt,
      data: result.data,
    });
  } catch {
    const message =
      "Failed to poll Monid run";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const GET = protectedApi(handleGET, {route:"poll",requests:120,receiptResponse:true});
