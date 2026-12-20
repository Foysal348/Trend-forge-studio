import { NextResponse } from "next/server";
import { configured, isDemoWorkspace, requestSession, runInWorkspace, sameOrigin, readBoundedJson } from "./workspace.mjs";
import { reserve, settle, journalReceipts } from "./quota.mjs";
import type { MonidReceipt } from "@/types/trendforge";

type Policy = { route: string; requests: number; budget?: (body: Record<string, unknown>) => number; receiptResponse?: boolean };
function deny(status: number, message: string) { return NextResponse.json({ error: { message } }, { status }); }
function knownReceipt(receipt: MonidReceipt) { return receipt.cached || receipt.reconciliationStatus === "settled" || receipt.reconciliationStatus === "zero_on_error" || (receipt.status === "BLOCKED" && receipt.actualCostUsd === 0 && receipt.reconciliationStatus !== "unreconciled"); }
export function protectedApi<R extends Request, A extends unknown[]>(handler: (req: R, ...args: A) => Promise<Response>, policy: Policy) {
  return async (req: R, ...args: A): Promise<Response> => {
    if (!configured()) return deny(503, "Production access and durable storage are not configured.");
    const id = requestSession(req);
    if (!id) return deny(401, "Sign in to TrendForge to continue.");
    if (req.method !== "GET" && !sameOrigin(req)) return deny(403, "Cross-origin request rejected.");
    let body: Record<string, unknown> = {};
    if (req.method !== "GET" && req.body) {
      try {
        const decoded = await readBoundedJson(req.clone(), 256 * 1024);
        if (decoded && typeof decoded === "object" && !Array.isArray(decoded)) body = decoded;
      } catch (error) {
        return deny(error instanceof RangeError ? 413 : 400, error instanceof RangeError ? "Request exceeds 256 KiB." : "Invalid JSON body.");
      }
    }
    const rawAmount = policy.budget?.(body) ?? 0;
    if (!Number.isFinite(rawAmount) || rawAmount < 0 || rawAmount > 25) return deny(400,"Invalid operation budget.");
    const amount = isDemoWorkspace(id) ? Math.min(rawAmount, 0.05) : rawAmount;
    return runInWorkspace(id, async () => {
      let reservation: Awaited<ReturnType<typeof reserve>> | undefined;
      try { reservation = await reserve(id, policy.route, amount, policy.requests); if(!reservation.allowed)return deny(reservation.status!, reservation.message!); }
      catch { return deny(503,"Durable quota service unavailable."); }
      try {
        const response=await handler(req,...args);
        if (policy.receiptResponse && response.ok) {
          const payload=await response.json(); const receipts: MonidReceipt[] = Array.isArray(payload.receipts) ? payload.receipts : payload.receipt ? [payload.receipt] : [];
          const journaled=await journalReceipts(receipts);
          if (Array.isArray(payload.receipts))payload.receipts=journaled; else if(payload.receipt)payload.receipt=journaled[0];
          const actual=receipts.reduce((total, receipt)=>total+(Number.isFinite(receipt.actualCostUsd)?Math.max(0,receipt.actualCostUsd):0),0);
          await settle(reservation,policy.budget?actual:0,amount===0 || receipts.length>0 && receipts.every(knownReceipt));
          return NextResponse.json(payload,{status:response.status,headers:{"Cache-Control":"no-store"}});
        }
        await settle(reservation,0,amount===0 || response.status===400 || response.status===401 || response.status===403 || response.status===404 || response.status===429);
        response.headers.set("Cache-Control","no-store"); return response;
      } catch { await settle(reservation,0,false).catch(()=>{}); return deny(503,"Operation could not be safely completed."); }
    });
  };
}
export function requestBudget(body: Record<string,unknown>, fallback:number): number { const value=body.maxCostUsd; return value===undefined?fallback:typeof value==="number"?value:NaN; }
