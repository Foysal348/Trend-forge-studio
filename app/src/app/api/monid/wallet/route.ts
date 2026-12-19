import { NextResponse } from "next/server";
import { getWalletBalance } from "@/lib/monid/client";

export async function GET() {
  try {
    const balance = await getWalletBalance();
    return NextResponse.json(balance);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch wallet balance";
    return NextResponse.json(
      {
        balanceUsd: null,
        currency: "USD",
        checkedAt: new Date().toISOString(),
        lowBalance: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
