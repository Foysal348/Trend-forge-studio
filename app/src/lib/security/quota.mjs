import { randomUUID, createHash } from "node:crypto";
import path from "node:path";
import { rootDirectory, workspaceDirectory, transaction } from "./workspace.mjs";
const micros = value => Math.ceil(Math.max(0, Number.isFinite(value) ? value : 0) * 1e6);
function cap() { const raw = process.env.PUBLIC_DAILY_SPEND_CAP_USD; return micros(raw === undefined ? 1.5 : Number(raw)); }
export async function reserve(id, route, amount, maxRequests, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10); const key = randomUUID();
  const requested = micros(amount);
  return transaction(path.join(rootDirectory(), "quota.json"), { days: {}, rates: {} }, state => {
    for (const old of Object.keys(state.days)) if (old < day && Object.values(state.days[old].holds).every(value => value === 0)) delete state.days[old];
    const pending = Object.values(state.days).reduce((sum, entry) => sum + Object.values(entry.holds).reduce((a,b)=>a+b,0),0);
    const current = state.days[day] ??= { spent: 0, holds: {} };
    if (requested > 0 && current.spent + pending + requested > cap()) return { allowed: false, message: "Daily spend allowance exhausted.", status: 429 };
    for (const rateKey of Object.keys(state.rates)) { state.rates[rateKey] = state.rates[rateKey].filter(time => now - time < 3600000); if (!state.rates[rateKey].length) delete state.rates[rateKey]; }
    const rateKey = `${id}:${route}`; const history = state.rates[rateKey] ??= [];
    if (history.length >= maxRequests) return { allowed: false, message: "Request rate limit reached. Try again later.", status: 429 };
    history.push(now); current.holds[key] = requested;
    return { allowed: true, day, key, requested };
  });
}
export async function settle(reservation, actual, certain) { if (!reservation.allowed) return; await transaction(path.join(rootDirectory(), "quota.json"), { days: {}, rates: {} }, state => { const day = state.days[reservation.day]; if (!day || !Object.hasOwn(day.holds, reservation.key)) return; const amount = day.holds[reservation.key]; delete day.holds[reservation.key]; day.spent += certain ? micros(actual) : Math.max(amount, micros(actual)); }); }
export function verifyLedger(entries) { let previous="genesis";const ids=new Set();for(const entry of entries){const {envelopeHash,...payload}=entry;if(ids.has(entry.id)||payload.previousReceiptHash!==previous||createHash("sha256").update(JSON.stringify(payload)).digest("hex")!==envelopeHash)return false;ids.add(entry.id);previous=envelopeHash;}return true; }
export async function journalReceipts(receipts) { if (!receipts.length) return receipts; return transaction(path.join(workspaceDirectory(), "receipt-ledger.json"), { entries: [] }, state => { if(!verifyLedger(state.entries))throw new Error("Receipt ledger integrity failure"); const byId = new Map(state.entries.map(entry => [entry.id,entry])); let previous = state.entries.at(-1)?.envelopeHash ?? "genesis"; return receipts.map(receipt => { if (byId.has(receipt.id)) return byId.get(receipt.id); const payload={...receipt};delete payload.envelopeHash;delete payload.previousReceiptHash;const chainPayload={...payload,previousReceiptHash:previous};const entry = {...chainPayload,envelopeHash:createHash("sha256").update(JSON.stringify(chainPayload)).digest("hex")}; previous = entry.envelopeHash; state.entries.push(entry); byId.set(entry.id, entry); return entry; }); }); }
export async function readLedger() { const { readJson } = await import("./workspace.mjs"); const entries=(await readJson(path.join(workspaceDirectory(), "receipt-ledger.json"), {entries:[]})).entries;if(!verifyLedger(entries))throw new Error("Receipt ledger integrity failure");return entries; }
