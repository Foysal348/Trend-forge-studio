"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "tf_ignition_seen_v2";

export function ForgeIgnition() {
  // Start in "active" on first paint/SSR so the splash appears FIRST with zero workspace flash.
  const [stage, setStage] = useState<"active" | "fade" | "done">("active");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      seen = false;
    }

    if (reduced || seen) {
      const skipId = window.setTimeout(() => setStage("done"), 0);
      return () => window.clearTimeout(skipId);
    }

    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing modes.
    }

    const fadeId = window.setTimeout(() => setStage("fade"), 3600);
    const doneId = window.setTimeout(() => setStage("done"), 4050);

    return () => {
      window.clearTimeout(fadeId);
      window.clearTimeout(doneId);
    };
  }, []);

  if (stage === "done") return null;

  return (
    <div
      role="status"
      aria-label="TrendForge Studio launching"
      onClick={() => setStage("done")}
      className={`tf-ignition-overlay ${stage === "fade" ? "tf-ignition-fade" : ""}`}
    >
      <style>{css}</style>
      <div className="tf-ignition-card">
        <div className="tf-ignition-ring">
          <div className="tf-ignition-badge">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 2.5C8.2 7.2 6.5 10.1 6.5 13.6C6.5 16.9 9 19.5 12 19.5C15 19.5 17.5 16.9 17.5 13.6C17.5 11.4 16.4 9.3 14.8 7.5C14.7 9.4 13.8 10.6 12.6 11.2C13.3 8.9 13.1 5.6 12 2.5Z"
                fill="#fff7ed"
              />
            </svg>
          </div>
        </div>
        <div className="tf-ignition-title">TrendForge Studio</div>
        <div className="tf-ignition-sub">BURN THE CHAT · MONID + OPENUI</div>
        <div className="tf-ignition-track" aria-hidden="true">
          <div className="tf-ignition-bar" />
        </div>
        <div className="tf-ignition-hint">Initializing live workspace…</div>
      </div>
    </div>
  );
}

const css = `
.tf-ignition-overlay{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:radial-gradient(circle at 50% 42%,rgba(255,107,44,0.18),rgba(7,9,15,0.985) 58%);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);transition:opacity .45s cubic-bezier(.22,1,.36,1),transform .45s cubic-bezier(.22,1,.36,1);cursor:pointer;}
.tf-ignition-fade{opacity:0;transform:scale(1.03);pointer-events:none;}
.tf-ignition-card{display:grid;justify-items:center;gap:12px;animation:tf-ign-in .45s cubic-bezier(.22,1,.36,1) both;}
.tf-ignition-ring{padding:7px;border-radius:24px;background:linear-gradient(135deg,rgba(255,107,44,0.42),rgba(244,63,94,0.25));box-shadow:0 0 54px rgba(255,107,44,0.45);}
.tf-ignition-badge{width:60px;height:60px;border-radius:17px;display:grid;place-items:center;background:linear-gradient(135deg,#ff6b2c,#f43f5e);animation:tf-ign-pulse 1.1s ease-in-out infinite alternate;}
.tf-ignition-title{font-size:1.5rem;font-weight:800;letter-spacing:-0.03em;color:#f8fafc;line-height:1.1;}
.tf-ignition-sub{font-size:0.72rem;font-weight:700;letter-spacing:0.2em;color:#ffb489;opacity:0.95;}
.tf-ignition-track{width:220px;height:3.5px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;margin-top:6px;}
.tf-ignition-bar{height:100%;width:100%;border-radius:999px;background:linear-gradient(90deg,#ff6b2c,#f43f5e,#38bdf8);transform-origin:left center;animation:tf-ign-sweep 3.6s cubic-bezier(.22,1,.36,1) forwards;}
.tf-ignition-hint{font-size:0.72rem;color:#94a3b8;letter-spacing:0.04em;margin-top:2px;}
@keyframes tf-ign-in{from{opacity:0;transform:translateY(8px) scale(.96);}to{opacity:1;transform:translateY(0) scale(1);}}
@keyframes tf-ign-pulse{from{transform:scale(1);}to{transform:scale(1.07);}}
@keyframes tf-ign-sweep{from{transform:scaleX(.05);}to{transform:scaleX(1);}}
`;
