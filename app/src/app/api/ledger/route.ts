import { NextResponse } from "next/server";
import { protectedApi } from "@/lib/security/api-access";
import { readLedger } from "@/lib/security/quota.mjs";
async function ledger(){return NextResponse.json({receipts:await readLedger()});}
export const GET=protectedApi(ledger,{route:"ledger",requests:120});
