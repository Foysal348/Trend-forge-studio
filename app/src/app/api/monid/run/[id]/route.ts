import { NextRequest, NextResponse } from "next/server";
import { pollRun } from "@/lib/monid/client";

export async function GET(
  _req: NextRequest,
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

    const result = await pollRun(runId, { singleCheck: true });
    return NextResponse.json({
      receipt: result.receipt,
      data: result.data,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to poll Monid run";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
