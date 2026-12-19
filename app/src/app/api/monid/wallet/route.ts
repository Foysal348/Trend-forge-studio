import { protectedApi } from "@/lib/security/api-access";
import { NextResponse } from "next/server";
import { getWalletBalance } from "@/lib/monid/client";

async function handleGET() {
  try {
    const balance = await getWalletBalance();
    return NextResponse.json(balance);
  } catch {
    const message =
      "Failed to fetch wallet balance";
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

export const GET = protectedApi(handleGET, {route:"wallet",requests:120});
