"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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

type NodeId = "monid" | "sources" | "matcher" | "margin" | "creative";

const NODE_COLORS: Record<NodeId, { hex: string; rgb: string; xPct: number }> = {
  monid: { hex: "#06b6d4", rgb: "6, 182, 212", xPct: 12 },
  sources: { hex: "#ff6b2c", rgb: "255, 107, 44", xPct: 31 },
  matcher: { hex: "#10b981", rgb: "16, 185, 129", xPct: 50 },
  margin: { hex: "#f59e0b", rgb: "245, 158, 11", xPct: 69 },
  creative: { hex: "#a855f7", rgb: "168, 85, 247", xPct: 88 },
};

/**
 * Dynamic 60fps circuit bus canvas with traveling data packets & pulsing nodes.
 */
function CircuitBackgroundCanvas({
  activeRgb,
  isScanning,
}: {
  activeRgb: string;
  isScanning: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRgbRef = useRef(activeRgb);
  const scanningRef = useRef(isScanning);
  useEffect(() => { activeRgbRef.current = activeRgb; }, [activeRgb]);
  useEffect(() => { scanningRef.current = isScanning; }, [isScanning]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 1;
    let height = 1;
    let rafId = 0;
    let t = 0;

    const laneColors = [
      "6, 182, 212",
      "255, 107, 44",
      "16, 185, 129",
      "245, 158, 11",
      "168, 85, 247",
    ];

    const packets = Array.from({ length: 18 }, (_, i) => ({
      lane: i % 5,
      x: Math.random(),
      speed: 0.0022 + Math.random() * 0.0026,
      len: 36 + Math.random() * 44,
      rgb: laneColors[i % laneColors.length],
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);
      const speedMul = scanningRef.current ? 1.85 : 1;

      // 5 subtle horizontal circuit bus tracks
      for (let lane = 0; lane < 5; lane++) {
        const y = height * (0.16 + lane * 0.17);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.strokeStyle = `rgba(${laneColors[lane]}, 0.14)`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Pulsing junction nodes along each track
        for (let k = 1; k <= 6; k++) {
          const jx = (width / 7) * k;
          const pulse = 0.35 + 0.45 * Math.sin(t * 2.1 + lane * 1.1 + k * 0.8);
          ctx.beginPath();
          ctx.arc(jx, y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${laneColors[lane]}, ${(pulse * 0.5).toFixed(3)})`;
          ctx.fill();
        }
      }

      // Glowing traveling light packets
      for (const p of packets) {
        if (animate) {
          p.x += p.speed * speedMul;
          if (p.x > 1.12) {
            p.x = -0.12;
            p.rgb =
              Math.random() < 0.35
                ? activeRgbRef.current
                : laneColors[p.lane];
          }
        }
        const y = height * (0.16 + p.lane * 0.17);
        const headX = p.x * width;
        const tailX = headX - p.len;

        const grad = ctx.createLinearGradient(tailX, y, headX, y);
        grad.addColorStop(0, `rgba(${p.rgb}, 0)`);
        grad.addColorStop(0.7, `rgba(${p.rgb}, 0.55)`);
        grad.addColorStop(1, `rgba(${p.rgb}, 0.95)`);

        ctx.beginPath();
        ctx.moveTo(tailX, y);
        ctx.lineTo(headX, y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Bright head dot
        ctx.beginPath();
        ctx.arc(headX, y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.rgb}, 0.95)`;
        ctx.fill();
      }
    };

    const loop = () => {
      if (!document.hidden) {
        t += 0.016;
        draw(true);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    if (reducedMotion) {
      draw(false);
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
        opacity: 0.85,
      }}
    />
  );
}

/**
 * Micro-explosion particle burst & magnetic reassemble effect for circuit node icons.
 * Runs 60fps only during the ~760ms burst/reassemble cycle (0% CPU when idle).
 */
function ParticleBurstIcon({
  icon,
  accent,
  rgb,
  triggerCount,
}: {
  icon: React.ReactNode;
  accent: string;
  rgb: string;
  triggerCount: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bursting, setBursting] = useState(false);

  useEffect(() => {
    if (triggerCount === 0) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const SIZE = 84;
    const CENTER = SIZE / 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 34 micro-particles seeded around the icon silhouette
    const particles = Array.from({ length: 34 }, (_, i) => {
      const homeAngle = (i / 34) * Math.PI * 2;
      const homeR = i < 12 ? 3.5 : i < 24 ? 6.5 : 9;
      const hx = CENTER + Math.cos(homeAngle) * homeR;
      const hy = CENTER + Math.sin(homeAngle) * homeR;
      const burstAngle = homeAngle + (Math.random() - 0.5) * 0.7;
      const burstDist = 14 + Math.random() * 22;
      const swirl = (Math.random() - 0.5) * 0.9;
      return {
        hx,
        hy,
        tx: CENTER + Math.cos(burstAngle) * burstDist,
        ty: CENTER + Math.sin(burstAngle) * burstDist,
        swirl,
        size: 1.15 + Math.random() * 1.45,
        bright: i % 5 === 0,
      };
    });

    const BURST_MS = 270;
    const HOLD_MS = 70;
    const REASSEMBLE_MS = 400;
    const TOTAL_MS = BURST_MS + HOLD_MS + REASSEMBLE_MS;
    const start = performance.now();
    let rafId = 0;

    const showId = window.setTimeout(() => setBursting(true), 0);

    const frame = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, SIZE, SIZE);

      if (elapsed >= TOTAL_MS) {
        setBursting(false);
        return;
      }

      // Soft flash ring during initial burst
      if (elapsed < 220) {
        const rp = elapsed / 220;
        ctx.beginPath();
        ctx.arc(CENTER, CENTER, 6 + rp * 24, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, ${((1 - rp) * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      for (const p of particles) {
        let x = p.hx;
        let y = p.hy;
        let alpha = 1;

        if (elapsed < BURST_MS) {
          // Explosive outward ease-out cubic
          const u = elapsed / BURST_MS;
          const e = 1 - Math.pow(1 - u, 3);
          const angleShift = p.swirl * e;
          const dx = (p.tx - p.hx) * e;
          const dy = (p.ty - p.hy) * e;
          x = p.hx + dx * Math.cos(angleShift) - dy * Math.sin(angleShift);
          y = p.hy + dx * Math.sin(angleShift) + dy * Math.cos(angleShift);
        } else if (elapsed < BURST_MS + HOLD_MS) {
          const angleShift = p.swirl;
          const dx = p.tx - p.hx;
          const dy = p.ty - p.hy;
          x = p.hx + dx * Math.cos(angleShift) - dy * Math.sin(angleShift);
          y = p.hy + dx * Math.sin(angleShift) + dy * Math.cos(angleShift);
        } else {
          // Magnetic spring reassemble back to icon center
          const u = (elapsed - BURST_MS - HOLD_MS) / REASSEMBLE_MS;
          const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          const angleShift = p.swirl * (1 - e);
          const dx = (p.tx - p.hx) * (1 - e);
          const dy = (p.ty - p.hy) * (1 - e);
          x = p.hx + dx * Math.cos(angleShift) - dy * Math.sin(angleShift);
          y = p.hy + dx * Math.sin(angleShift) + dy * Math.cos(angleShift);
          alpha = u > 0.78 ? Math.max(0, 1 - (u - 0.78) / 0.22) : 1;
        }

        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.bright
          ? `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`
          : `rgba(${rgb}, ${(alpha * 0.95).toFixed(3)})`;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 7;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.clearTimeout(showId);
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, SIZE, SIZE);
      setBursting(false);
    };
  }, [triggerCount, accent, rgb]);

  return (
    <div
      style={{
        position: "relative",
        width: 32,
        height: 32,
        borderRadius: 9,
        background: `${accent}22`,
        border: `1px solid ${accent}55`,
        color: accent,
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        overflow: "visible",
      }}
    >
      <div
        style={{
          display: "grid",
          placeItems: "center",
          opacity: bursting ? 0 : 1,
          transform: bursting ? "scale(0.55)" : "scale(1)",
          transition: bursting
            ? "opacity 90ms ease-out, transform 120ms ease-out"
            : "opacity 180ms ease-in, transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        {icon}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 84,
          height: 84,
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
          zIndex: 6,
        }}
      />
    </div>
  );
}

export function LiveOrchestrationGraph({
  scan,
  isScanning = false,
  receipts = [],
}: LiveOrchestrationGraphProps) {
  const [activeNode, setActiveNode] = useState<NodeId>("monid");
  const [bursts, setBursts] = useState<Record<NodeId, number>>({
    monid: 0,
    sources: 0,
    matcher: 0,
    margin: 0,
    creative: 0,
  });
  const burstCooldownRef = useRef<Record<NodeId, boolean>>({
    monid: false,
    sources: false,
    matcher: false,
    margin: false,
    creative: false,
  });

  const triggerNodeBurst = useCallback((id: NodeId) => {
    if (burstCooldownRef.current[id]) return;
    burstCooldownRef.current[id] = true;
    setBursts((prev) => ({ ...prev, [id]: prev[id] + 1 }));
    window.setTimeout(() => {
      burstCooldownRef.current[id] = false;
    }, 740);
  }, []);

  const totalCost = receipts.reduce((s, r) => s + (r.actualCostUsd || 0), 0);
  const confirmed =
    scan?.arbitrageRows.filter((r) => r.matchStatus === "MATCH_CONFIRMED")
      .length ?? 0;
  const needsReview = scan?.needsReviewRows.length ?? 0;

  const details: Record<
    NodeId,
    { title: string; badge: string; tags: string[]; metric: string }
  > = {
    monid: {
      title: "Monid Gateway",
      badge: isScanning ? "LIVE" : scan ? "SETTLED" : "READY",
      tags: ["Discover → Inspect", "maxCost Cap", "HTTP Status Check", "$0 on Error"],
      metric: `${receipts.length} calls · $${totalCost.toFixed(4)}`,
    },
    sources: {
      title: "4-Source Fan-Out",
      badge: "2 WAVES",
      tags: ["TikTok (~8s)", "1688 (~7s)", "Reddit ($0)", "Amazon Parallel"],
      metric: scan
        ? `${scan.listings.length} items · ${scan.redditDiscussions.length} threads`
        : "Parallel Stream",
    },
    matcher: {
      title: "Identity Matcher",
      badge: "ANTI-TRAP",
      tags: ["Unit-Price Norm", "Pack-Size Guard", "Needs Review Bucket"],
      metric: scan
        ? `${confirmed} confirmed · ${needsReview} review`
        : "MATCH_CONFIRMED / NOT_COMPARABLE",
    },
    margin: {
      title: "0-LLM Margin Engine",
      badge: "0 TOKENS",
      tags: ["True Landed Cost", "Break-Even ROAS", "Base / Upside / Downside"],
      metric: "Deterministic calculation",
    },
    creative: {
      title: "OpenUI + Ad Studio",
      badge: "GROUNDED #959",
      tags: ["5% Number Check", "MiniMax Image", "ElevenLabs", "HeyGen Video"],
      metric: "Local Durable Assets",
    },
  };

  const active = details[activeNode];
  const activeColor = NODE_COLORS[activeNode];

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
        border: `1px solid rgba(${activeColor.rgb}, 0.28)`,
        backgroundColor: "#0a101d",
        padding: "18px 20px",
        boxShadow: "0 14px 40px rgba(0, 0, 0, 0.45)",
        transition: "border-color 300ms ease",
      }}
    >
      {/* Dynamic 60fps Circuit Trace Canvas */}
      <CircuitBackgroundCanvas
        activeRgb={activeColor.rgb}
        isScanning={isScanning}
      />

      {/* Dynamic Active-Node Radial Spotlight Glow */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -70,
          left: `${activeColor.xPct}%`,
          transform: "translateX(-50%)",
          width: 420,
          height: 220,
          borderRadius: "999px",
          background: `radial-gradient(circle, rgba(${activeColor.rgb}, 0.28), transparent 70%)`,
          filter: "blur(32px)",
          pointerEvents: "none",
          transition: "left 420ms cubic-bezier(0.22, 1, 0.36, 1), background 420ms ease",
          zIndex: 1,
        }}
      />

      {/* Sweeping top energy beam */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "2px",
          overflow: "hidden",
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        <div
          className="energy-beam"
          style={{
            width: "45%",
            height: "100%",
            background: `linear-gradient(90deg, transparent, ${activeColor.hex}, transparent)`,
          }}
        />
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Cpu size={16} color={activeColor.hex} />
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

      {/* Circuit Node Row */}
      <div
        style={{
          position: "relative",
          zIndex: 3,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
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
              aria-pressed={isSelected}
              onMouseEnter={() => triggerNodeBurst(node.id)}
              onClick={() => {
                setActiveNode(node.id);
                triggerNodeBurst(node.id);
              }}
              style={{
                position: "relative",
                overflow: "visible",
                textAlign: "left",
                cursor: "pointer",
                padding: "11px 12px",
                borderRadius: "12px",
                background: isSelected
                  ? "rgba(21, 30, 48, 0.94)"
                  : "rgba(13, 19, 32, 0.78)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                border: isSelected
                  ? `1px solid ${node.accent}`
                  : "1px solid rgba(255,255,255,0.09)",
                boxShadow: isSelected
                  ? `0 0 24px -5px ${node.accent}`
                  : "none",
                transition: "all 180ms ease",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <ParticleBurstIcon
                icon={node.icon}
                accent={node.accent}
                rgb={NODE_COLORS[node.id].rgb}
                triggerCount={bursts[node.id]}
              />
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
        style={{ position: "relative", zIndex: 3, display: "block", marginBottom: "12px", opacity: 0.9 }}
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
          strokeWidth="2.2"
          strokeDasharray="6 10"
          className="circuit-dash"
        />
      </svg>

      {/* Active Node Inspector — Zero Prose, Visual Chips Only */}
      <div
        style={{
          position: "relative",
          zIndex: 3,
          padding: "10px 14px",
          borderRadius: "12px",
          background: "rgba(9, 13, 22, 0.86)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
          border: "1px solid rgba(255,255,255,0.08)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.86rem", fontWeight: 700, color: "#ffffff" }}>
            {active.title}
          </span>
          <span
            className="tf-badge"
            style={{
              background: `rgba(${activeColor.rgb}, 0.16)`,
              color: activeColor.hex,
              border: `1px solid rgba(${activeColor.rgb}, 0.35)`,
              fontSize: "0.66rem",
            }}
          >
            {active.badge}
          </span>
          {active.tags.map((tag) => (
            <span
              key={tag}
              style={{
                padding: "3px 8px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#cbd5e1",
                fontSize: "0.72rem",
                fontWeight: 500,
              }}
            >
              {tag}
            </span>
          ))}
        </div>
        <div
          className="tf-num"
          style={{
            padding: "5px 11px",
            borderRadius: "10px",
            background: `rgba(${activeColor.rgb}, 0.12)`,
            border: `1px solid rgba(${activeColor.rgb}, 0.32)`,
            color: activeColor.hex,
            fontSize: "0.76rem",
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
