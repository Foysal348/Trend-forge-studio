import { AsyncLocalStorage } from "node:async_hooks";
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const scope = new AsyncLocalStorage();
export const SESSION_COOKIE = "tf_session";
const DEMO_ACCOUNT = "demo";
const DEMO_SIG_SALT = "demo-sandbox-v1";
const sessionPattern = /^[a-f0-9]{32}$/;
export function localMode() { return !process.env.VERCEL && (process.env.NODE_ENV !== "production" || process.env.TRENDFORGE_LOCAL_MODE === "1") && !process.env.TRENDFORGE_ACCESS_SECRET; }
export function rootDirectory() { return path.resolve(/*turbopackIgnore: true*/ process.env.TRENDFORGE_DATA_DIR || path.join(process.cwd(), "data")); }
export function configured() { return localMode() || Boolean(process.env.TRENDFORGE_ACCESS_SECRET?.length >= 16 && process.env.TRENDFORGE_DATA_DIR); }
export function workspaceId() { return scope.getStore() ?? "local"; }
export function workspaceDirectory() { const id = workspaceId(); return id === "local" ? rootDirectory() : path.join(rootDirectory(), "workspaces", id); }
export function runInWorkspace(id, task) { if (id !== "local" && !sessionPattern.test(id)) throw new Error("Invalid workspace"); return scope.run(id, task); }
function signature(value, secret) { return createHmac("sha256", secret).update(value).digest("hex"); }
function equal(a, b) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
function accounts() {
  if (!process.env.TRENDFORGE_ACCOUNTS_JSON) return null;
  try {
    const value = JSON.parse(process.env.TRENDFORGE_ACCOUNTS_JSON);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function accountPassword(account) {
  const configuredAccounts = accounts();
  if (!configuredAccounts) return account === "owner" ? process.env.TRENDFORGE_ACCESS_SECRET : undefined;
  return Object.hasOwn(configuredAccounts, account) ? configuredAccounts[account] : undefined;
}
function accountId(account) {
  return createHash("sha256").update(`trendforge-account:${account}`).digest("hex").slice(0, 32);
}
export function demoWorkspaceId() { return accountId(DEMO_ACCOUNT); }
export function isDemoWorkspace(id) { return id === demoWorkspaceId(); }
function accountFromId(id) {
  return Object.keys(accounts() ?? { owner: true }).find(account => accountId(account) === id);
}
function sessionSignature(value, account, key) {
  const password = accountPassword(account);
  if (typeof password !== "string" || password.length < 16) return null;
  // Password changes invalidate existing tokens without changing durable account IDs.
  return signature(`${value}.${signature(password, key)}`, key);
}
export function checkPassword(input, account = "owner") {
  const key = process.env.TRENDFORGE_ACCESS_SECRET;
  const expected = accountPassword(account);
  return typeof input === "string" && typeof expected === "string" && typeof key === "string" && expected.length >= 16 && equal(signature(input, key), signature(expected, key));
}
export function createSession(account = "owner", now = Date.now()) {
  const key = process.env.TRENDFORGE_ACCESS_SECRET;
  if (!key || key.length < 16) throw new Error("Access not configured");
  const value = `${accountId(account)}.${now + 7 * 24 * 60 * 60 * 1000}`;
  const mac = sessionSignature(value, account, key);
  if (!mac) throw new Error("Account unavailable");
  return `${value}.${mac}`;
}
export function createDemoSession(now = Date.now()) {
  const key = process.env.TRENDFORGE_ACCESS_SECRET;
  if (!key || key.length < 16) throw new Error("Access not configured");
  const value = `${demoWorkspaceId()}.${now + 24 * 60 * 60 * 1000}`;
  const mac = signature(`${value}.${DEMO_SIG_SALT}`, key);
  return `${value}.${mac}`;
}
export function verifySession(token, now = Date.now()) {
  if (localMode()) return "local";
  const key = process.env.TRENDFORGE_ACCESS_SECRET;
  if (!configured() || !key || typeof token !== "string") return null;
  const [id, expiry, mac, ...extra] = token.split(".");
  if (extra.length || !sessionPattern.test(id ?? "") || !/^\d{13}$/.test(expiry ?? "") || !/^[a-f0-9]{64}$/.test(mac ?? "") || Number(expiry) <= now) return null;
  if (id === demoWorkspaceId()) {
    const expectedDemo = signature(`${id}.${expiry}.${DEMO_SIG_SALT}`, key);
    return equal(mac, expectedDemo) ? id : null;
  }
  const account = accountFromId(id);
  const expected = account ? sessionSignature(`${id}.${expiry}`, account, key) : null;
  return expected && equal(mac, expected) ? id : null;
}
export function requestSession(req) { const cookie = req.headers.get("cookie")?.split(";").map(s => s.trim()).find(s => s.startsWith(`${SESSION_COOKIE}=`)); return verifySession(cookie?.slice(SESSION_COOKIE.length + 1)); }
export function sameOrigin(req) { if (req.headers.get("sec-fetch-site") === "cross-site") return false; const origin = req.headers.get("origin"); if (!origin) return true; try { return new URL(origin).origin === new URL(process.env.TRENDFORGE_ORIGIN || req.url).origin; } catch { return false; } }
export async function readJson(file, fallback) { try { return JSON.parse(await fs.readFile(file, "utf8")); } catch (error) { if (error?.code === "ENOENT") return fallback; throw error; } }
export async function atomicWrite(file, value) { await fs.mkdir(path.dirname(file), { recursive: true }); const temporary = `${file}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`; try { await fs.writeFile(temporary, JSON.stringify(value), { mode: 0o600 }); await fs.rename(temporary, file); } finally { await fs.unlink(temporary).catch(() => {}); } }
// Exclusive lock serializes short disk transactions across workers sharing a mount.
export async function withFileLock(file, task) { await fs.mkdir(path.dirname(file), { recursive: true }); const lock = `${file}.lock`; let handle; const deadline = Date.now() + 5000; while (!handle) { try { handle = await fs.open(lock, "wx", 0o600); } catch (error) { if (error?.code !== "EEXIST" || Date.now() >= deadline) throw error; await new Promise(resolve => setTimeout(resolve, 25)); } } try { return await task(); } finally { await handle.close(); await fs.unlink(lock).catch(() => {}); } }
export async function transaction(file, fallback, change) { return withFileLock(file, async () => { const value = await readJson(file, fallback); const result = await change(value); await atomicWrite(file, value); return result; }); }

export async function readBoundedJson(req, maximum) {
  if (!req.body) return {};
  const reader = req.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) { void reader.cancel(); throw new RangeError("Request body too large"); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally { reader.releaseLock(); }
}
