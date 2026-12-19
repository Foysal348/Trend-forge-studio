"use client";

import React, { useState } from "react";
import {
  Cpu,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import type { MonidReceipt, NicheScanResult } from "@/types/trendforge";

export interface LiveOrchestrationGraphProps {
  scan: NicheScanResult | null;
  isScanning?: boolean;
  receipts?: MonidReceipt[];
}

type NodeId =
  | "monid"
  | "sources"
  | "matcher"
  | "margin"
  | "creative";

export function LiveOrchestrationGraph({
  scan,
  isScanning = false,
  receipts = [],
}: LiveOrchestrationGraphProps) {
  const [activeNode, setActiveNode] = useState<NodeId>("monid");

  const totalCost = receipts.reduce((s, r) => s + (r.actualCostUsd || 0), 0);
  const confirmed =
    scan?.arbitrageRows.filter((r) => r.matchStatus === "MATCH_CONFIRMED")
      .length ?? 0;
  const needsReview = scan?.needsReviewRows.length ?? 0;

  const details: Record<
    NodeId,
    { title: string; badge: string; desc: string; metric: string }
  > = {
    monid: {
      title: "Monid Unified Tool Gateway (Discover → Inspect → Run)",
      badge: isScanning ? "LIVE RUNNING" : scan ? "SETTLED" : "READY",
      desc: "Runs dynamic schema inspection, enforces your USD run cap (BLOCKED on overflow), checks both lifecycle status and providerResponse.httpStatus, and logs actual settled cost per call.",
      metric: `${receipts.length} call(s) · $${totalCost.toFixed(4)} settled`,
    },
    sources: {
      title: "Two-Stage Parallel Market Fan-Out",
      badge: "4 LIVE SOURCES",
      desc: "Wave 1 fires TikTok Shop, 1688 Wholesale, and Reddit in parallel (~4–8s) so screens stream immediately while Wave 2 merges Amazon US DataForSEO products seamlessly.",
      metric: scan
        ? `${scan.listings.length} listings · ${scan.redditDiscussions.length} Reddit threads`
        : "TikTok · 1688 · Reddit · Amazon",
    },
    matcher: {
      title: "Product Identity & Pack-Size Matcher",
      badge: "ANTI-TRAP GUARD",
      desc: "Normalizes pack counts (e.g. 2-pack vs 1-pack) to per-unit prices and separates NOT_COMPARABLE or missing-price rows into Needs Review so false arbitrage never pollutes rankings.",
      metric: scan
        ? `${confirmed} confirmed · ${needsReview} Needs Review`
        : "MATCH_CONFIRMED / POSSIBLE / NOT_COMPARABLE",
    },
    margin: {
      title: "Deterministic Zero-LLM Landed-Cost Engine",
      badge: "0 LLM TOKENS",
      desc: "OpenUI Query() calls POST /api/margin directly on every slider drag — computing landed cost, break-even ROAS, MOQ cash tied up, and Base/Upside/Downside stress scenarios with zero LLM latency.",
      metric: "Instant recalculation · 5/5 unit tests passing",
    },
    creative: {
      title: "OpenUI Renderer + Economics-Gated Creative Studio",
      badge: "GROUNDED (#959)",
      desc: "Validates LLM outputs against live Monid numbers within 5% tolerance and turns real Reddit buyer complaints into MiniMax hero images, ElevenLabs voiceovers, and HeyGen videos persisted locally.",
      metric: "MiniMax · ElevenLabs · HeyGen + OpenUI Lang",
    },
  };

  const active = details[activeNode];

  const nodes: Array<{
    id: NodeId;
    label: string;
    sub: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: "monid",
      label: "Monid Gateway",
      sub: "Discover · Inspect",
      icon: <Database size={16} />,
      accent: "#06b6d4",
    },
    {
      id: "sources",
      label: "4 Live Sources",
      sub: "Fast + Amazon Wave",
      icon: <Layers size={16} />,
      accent: "#ff6b2c",
    },
    {
      id: "matcher",
      label: "Identity Matcher",
      sub: "Pack-Size Guard",
      icon: <ShieldCheck size={16} />,
      accent: "#10b981",
    },
    {
      id: "margin",
      label: "0-LLM Margin",
      sub: "Downside Stress",
      icon: <TrendingUp size={16} />,
      accent: "#f59e0b",
    },
    {
      id: "creative",
      label: "OpenUI + Studio",
      sub: "Grounded Ads",
      icon: <Sparkles size={16} />,
      accent: "#a855f7",
    },
  ];

  return (
    <section
      className="dot-grid-navy"
      style={{
        position: "relative",
        overflow: "hidden",
        borderRadius: "16px",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        backgroundColor: "#0a101d",
        padding: "18px 20px",
        boxShadow: "0 14px 40px rgba(0, 0, 0, 0.45)",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -80,
          left: "50%",
          transform: "translateX(-50%)",
          width: 440,
          height: 180,
          borderRadius: "999px",
          background:
            "radial-gradient(circle, rgba(255,107,44,0.18), rgba(6,182,212,0.10), transparent 70%)",
          filter: "blur(28px)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Cpu size={16} color="#06b6d4" />
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#cbd5e1",
            }}
          >
            Live Orchestration Circuit
          </span>
          <span
            className="tf-badge"
            style={{
              background: isScanning
                ? "rgba(255, 107, 44, 0.18)"
                : "rgba(16, 185, 129, 0.14)",
              color: isScanning ? "#ff8c5a" : "#34d399",
              border: isScanning
                ? "1px solid rgba(255, 107, 44, 0.4)"
                : "1px solid rgba(16, 185, 129, 0.35)",
              fontSize: "0.68rem",
            }}
          >
            <Zap size={11} style={{ marginRight: 3 }} />
            {isScanning ? "STREAMING LIVE" : "INTERACTIVE · CLICK ANY NODE"}
          </span>
        </div>
        <span
          className="tf-num"
          style={{ fontSize: "0.76rem", color: "#94a3b8" }}
        >
          1 API Key · 4+ Providers · 0-LLM Sliders
        </span>
      </div>

      {/* Circuit Node Row with Animated Dashed Connectors */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "10px",
          marginBottom: "14px",
        }}
      >
        {nodes.map((node, idx) => {
          const isSelected = activeNode === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setActiveNode(node.id)}
              style={{
                position: "relative",
                textAlign: "left",
                padding: "11px 12px",
                borderRadius: "12px",
                background: isSelected
                  ? "rgba(21, 30, 48, 0.96)"
                  : "rgba(13, 19, 32, 0.78)",
                border: isSelected
                  ? `1px solid ${node.accent}`
                  : "1px solid rgba(255,255,255,0.08)",
                boxShadow: isSelected
                  ? `0 0 22px -6px ${node.accent}`
                  : "none",
                transition: "all 180ms ease",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  background: `${node.accent}22`,
                  border: `1px solid ${node.accent}55`,
                  color: node.accent,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                {node.icon}
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    color: "#f8fafc",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {idx + 1}. {node.label}
                </div>
                <div
                  style={{
                    fontSize: "0.7rem",
                    color: "#94a3b8",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {node.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Animated SVG Signal Beam */}
      <svg
        width="100%"
        height="14"
        viewBox="0 0 1000 14"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ display: "block", marginBottom: "12px", opacity: 0.85 }}
      >
        <defs>
          <linearGradient id="tfCircuitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="35%" stopColor="#ff6b2c" />
            <stop offset="70%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <line
          x1="10"
          y1="7"
          x2="990"
          y2="7"
          stroke="url(#tfCircuitGrad)"
          strokeWidth="2"
          strokeDasharray="6 10"
          className="circuit-dash"
        />
      </svg>

      {/* Active Node Inspector */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          padding: "12px 14px",
          borderRadius: "12px",
          background: "rgba(9, 13, 22, 0.85)",
          border: "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: "1 1 360px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#ffffff" }}>
              {active.title}
            </span>
            <span
              className="tf-badge"
              style={{
                background: "rgba(255,255,255,0.06)",
                color: "#38bdf8",
                fontSize: "0.66rem",
              }}
            >
              {active.badge}
            </span>
          </div>
          <p style={{ fontSize: "0.8rem", color: "#94a3b8", lineHeight: 1.5 }}>
            {active.desc}
          </p>
        </div>
        <div
          className="tf-num"
          style={{
            padding: "6px 12px",
            borderRadius: "10px",
            background: "rgba(6, 182, 212, 0.1)",
            border: "1px solid rgba(6, 182, 212, 0.25)",
            color: "#67e8f9",
            fontSize: "0.78rem",
            fontWeight: 600,
          }}
        >
          {active.metric}
        </div>
      </div>
    </section>
  );
}

export default LiveOrchestrationGraph;
