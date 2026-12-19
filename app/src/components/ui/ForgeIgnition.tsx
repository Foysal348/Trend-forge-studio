"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "tf_ignition_seen_v1";

export function ForgeIgnition() {
  const [stage, setStage] = useState<"idle" | "active" | "fade" | "done">("idle");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      seen = false;
    }

    if (reduced || seen) {
      return;
    }

    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing modes.
    }

    const startId = window.setTimeout(() => setStage("active"), 0);
    const fadeId = window.setTimeout(() => setStage("fade"), 780);
    const doneId = window.setTimeout(() => setStage("done"), 1140);

    return () => {
      window.clearTimeout(startId);
      window.clearTimeout(fadeId);
      window.clearTimeout(doneId);
    };
  }, []);

  if (stage === "idle" || stage === "done") return null;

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
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
      </div>
    </div>
  );
}

const css = `
.tf-ignition-overlay{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:radial-gradient(circle at 50% 42%,rgba(255,107,44,0.16),rgba(7,9,15,0.97) 58%);backdrop-filter:blur(10px);transition:opacity .36s cubic-bezier(.22,1,.36,1),transform .36s cubic-bezier(.22,1,.36,1);cursor:pointer;}
.tf-ignition-fade{opacity:0;transform:scale(1.03);pointer-events:none;}
.tf-ignition-card{display:grid;justify-items:center;gap:12px;animation:tf-ign-in .35s cubic-bezier(.22,1,.36,1) both;}
.tf-ignition-ring{padding:6px;border-radius:22px;background:linear-gradient(135deg,rgba(255,107,44,0.35),rgba(244,63,94,0.22));box-shadow:0 0 44px rgba(255,107,44,0.38);}
.tf-ignition-badge{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(135deg,#ff6b2c,#f43f5e);animation:tf-ign-pulse .75s ease-in-out infinite alternate;}
.tf-ignition-title{font-size:1.35rem;font-weight:800;letter-spacing:-0.03em;color:#f8fafc;line-height:1.1;}
.tf-ignition-sub{font-size:0.68rem;font-weight:700;letter-spacing:0.18em;color:#ffb489;opacity:0.9;}
.tf-ignition-track{width:176px;height:3px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;margin-top:4px;}
.tf-ignition-bar{height:100%;width:100%;border-radius:999px;background:linear-gradient(90deg,#ff6b2c,#f43f5e,#38bdf8);transform-origin:left center;animation:tf-ign-sweep .75s cubic-bezier(.22,1,.36,1) forwards;}
@keyframes tf-ign-in{from{opacity:0;transform:translateY(8px) scale(.96);}to{opacity:1;transform:translateY(0) scale(1);}}
@keyframes tf-ign-pulse{from{transform:scale(1);}to{transform:scale(1.06);}}
@keyframes tf-ign-sweep{from{transform:scaleX(.08);}to{transform:scaleX(1);}}
`;
