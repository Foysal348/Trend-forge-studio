"use client";

import { useState, type FormEvent } from "react";
import { Flame, ShieldCheck, Sparkles, SlidersHorizontal, Radar, Lock } from "lucide-react";

export default function AccessGate({ configured }: { configured: boolean }) {
  const [account, setAccount] = useState("owner");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busyMode, setBusyMode] = useState<null | "demo" | "owner">(null);

  async function launchDemo() {
    setBusyMode("demo");
    setError("");
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "demo" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start Judge Sandbox");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start Judge Sandbox");
      setBusyMode(null);
    }
  }

  async function submitOwner(e: FormEvent) {
    e.preventDefault();
    setBusyMode("owner");
    setError("");
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign-in failed");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
      setBusyMode(null);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem 1rem",
        background:
          "radial-gradient(ellipse 720px 480px at 50% 18%, rgba(255,107,44,0.16), transparent 65%), radial-gradient(ellipse 560px 420px at 85% 90%, rgba(6,182,212,0.12), transparent 65%), #070a12",
      }}
    >
      <main
        className="tf-card"
        style={{
          maxWidth: 560,
          width: "100%",
          padding: "2rem",
          display: "grid",
          gap: "1.25rem",
          border: "1px solid rgba(255,107,44,0.28)",
          boxShadow: "0 24px 70px rgba(0,0,0,0.65)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "linear-gradient(135deg, #ff6b2c, #f43f5e)",
                display: "grid",
                placeItems: "center",
                color: "#fff",
                boxShadow: "0 0 28px rgba(255,107,44,0.45)",
              }}
              aria-hidden="true"
            >
              <Flame size={22} strokeWidth={2.4} />
            </div>
            <div>
              <h1 style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.02em", margin: 0 }}>
                TrendForge Studio
              </h1>
              <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>
                Burn The Chat · Application Track + Best Use of Monid
              </div>
            </div>
          </div>
          <span
            className="tf-badge"
            style={{
              background: "rgba(255,107,44,0.14)",
              color: "#ff8c5a",
              border: "1px solid rgba(255,107,44,0.35)",
              fontSize: "0.72rem",
            }}
          >
            OpenUI × Monid
          </span>
        </div>

        <div style={{ display: "grid", gap: "0.55rem" }}>
          <div
            style={{
              fontSize: "1.75rem",
              fontWeight: 900,
              letterSpacing: "-0.03em",
              lineHeight: 1.1,
              color: "#f8fafc",
            }}
          >
            Type a niche.{" "}
            <span
              style={{
                background: "linear-gradient(95deg, #ffb347, #ff6b2c, #f43f5e)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              See the money.
            </span>
          </div>
          <p style={{ fontSize: "0.88rem", color: "#cbd5e1", lineHeight: 1.5, margin: 0 }}>
            Live 4-source arbitrage via Monid, deterministic 0-LLM margin stress-testing, and interactive OpenUI decision boards — no chat walls.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
            gap: "0.6rem",
          }}
        >
          <div
            style={{
              padding: "0.65rem 0.75rem",
              borderRadius: 10,
              background: "rgba(6,182,212,0.08)",
              border: "1px solid rgba(6,182,212,0.25)",
              fontSize: "0.76rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#67e8f9", fontWeight: 700 }}>
              <Radar size={14} /> 4 Live Sources
            </div>
            <div style={{ color: "#94a3b8", marginTop: 3 }}>TikTok · Amazon · 1688 · Reddit</div>
          </div>
          <div
            style={{
              padding: "0.65rem 0.75rem",
              borderRadius: 10,
              background: "rgba(16,185,129,0.08)",
              border: "1px solid rgba(16,185,129,0.25)",
              fontSize: "0.76rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#6ee7b7", fontWeight: 700 }}>
              <SlidersHorizontal size={14} /> 0-LLM Margin
            </div>
            <div style={{ color: "#94a3b8", marginTop: 3 }}>Base / Upside / Downside</div>
          </div>
          <div
            style={{
              padding: "0.65rem 0.75rem",
              borderRadius: 10,
              background: "rgba(255,107,44,0.08)",
              border: "1px solid rgba(255,107,44,0.25)",
              fontSize: "0.76rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#fdba74", fontWeight: 700 }}>
              <Sparkles size={14} /> OpenUI Lang
            </div>
            <div style={{ color: "#94a3b8", marginTop: 3 }}>Grounded Decision Cards</div>
          </div>
        </div>

        {configured ? (
          <>
            <div style={{ display: "grid", gap: "0.5rem" }}>
              <button
                type="button"
                className="tf-btn-primary"
                disabled={busyMode !== null}
                onClick={() => void launchDemo()}
                style={{
                  width: "100%",
                  justifyContent: "center",
                  padding: "0.85rem 1.1rem",
                  fontSize: "0.95rem",
                  fontWeight: 700,
                }}
              >
                <Sparkles size={16} />
                {busyMode === "demo"
                  ? "Opening Judge Sandbox…"
                  : "Launch Live Judge Sandbox (No Passcode Needed)"}
              </button>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  fontSize: "0.74rem",
                  color: "#94a3b8",
                }}
              >
                <ShieldCheck size={13} color="#10b981" />
                Live Monid scans capped at $0.05/run · Unlimited 0-LLM Margin, Watchlist &amp; OpenUI
              </div>
            </div>

            {error ? (
              <p role="alert" style={{ color: "#fda4af", fontSize: "0.84rem", margin: 0 }}>
                {error}
              </p>
            ) : null}

            <details
              style={{
                borderTop: "1px solid rgba(255,255,255,0.08)",
                paddingTop: "0.85rem",
              }}
            >
              <summary
                style={{
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  color: "#94a3b8",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  userSelect: "none",
                }}
              >
                <Lock size={13} /> Owner Passcode Unlock (Full Wallet + Paid Media Studio)
              </summary>
              <form
                onSubmit={submitOwner}
                style={{ display: "grid", gap: "0.75rem", marginTop: "0.9rem" }}
              >
                <div style={{ display: "grid", gap: "0.3rem" }}>
                  <label htmlFor="tf-account" style={{ fontSize: "0.78rem", color: "#cbd5e1" }}>
                    Account
                  </label>
                  <input
                    id="tf-account"
                    className="tf-input"
                    autoComplete="username"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: "grid", gap: "0.3rem" }}>
                  <label htmlFor="tf-access" style={{ fontSize: "0.78rem", color: "#cbd5e1" }}>
                    Workspace passcode
                  </label>
                  <input
                    id="tf-access"
                    className="tf-input"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <button className="tf-btn-ghost" disabled={busyMode !== null} style={{ justifyContent: "center" }}>
                  {busyMode === "owner" ? "Signing in…" : "Unlock Owner Workspace"}
                </button>
              </form>
            </details>
          </>
        ) : (
          <p style={{ color: "#fda4af", fontSize: "0.88rem" }}>
            Ask the workspace owner to configure production access and persistent storage.
          </p>
        )}
      </main>
    </div>
  );
}
