"use client";

import React, { useEffect, useState } from "react";
import type { FreshnessState, HeatScoreBreakdown } from "@/types/trendforge";

export interface HeatScoreProps {
  heatScore: HeatScoreBreakdown;
  niche?: string;
}

const VERDICT_META: Record<
  HeatScoreBreakdown["verdict"],
  { label: string; badgeClass: string; color: string; glow: string }
> = {
  STRONG_BUY: {
    label: "Strong Buy",
    badgeClass: "tf-badge tf-badge--emerald",
    color: "#10b981",
    glow: "rgba(16, 185, 129, 0.35)",
  },
  WATCH: {
    label: "Watchlist",
    badgeClass: "tf-badge tf-badge--cyan",
    color: "#06b6d4",
    glow: "rgba(6, 182, 212, 0.35)",
  },
  CAUTION: {
    label: "Caution",
    badgeClass: "tf-badge tf-badge--amber",
    color: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.35)",
  },
  AVOID: {
    label: "Avoid",
    badgeClass: "tf-badge tf-badge--rose",
    color: "#f43f5e",
    glow: "rgba(244, 63, 94, 0.35)",
  },
};

const FRESHNESS_META: Record<FreshnessState, { label: string; className: string }> = {
  live: { label: "Live", className: "tf-badge tf-badge--live" },
  cached: { label: "Cached", className: "tf-badge tf-badge--cached" },
  stale: { label: "Stale", className: "tf-badge tf-badge--stale" },
  unavailable: { label: "Unavailable", className: "tf-badge tf-badge--unavailable" },
};

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso || "Unknown time";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getBarColor(score: number): string {
  if (score >= 75) return "#10b981";
  if (score >= 55) return "#06b6d4";
  if (score >= 38) return "#f59e0b";
  return "#f43f5e";
}

export function HeatScore({ heatScore, niche }: HeatScoreProps) {
  const targetScore = clampScore(heatScore.total);
  const [displayScore, setDisplayScore] = useState<number>(targetScore);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const frame = window.requestAnimationFrame(() => setDisplayScore(targetScore));
      return () => window.cancelAnimationFrame(frame);
    }

    let frameId = 0;
    const duration = 680;
    const startTime = performance.now();

    const animate = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(targetScore * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [targetScore]);

  const verdict = VERDICT_META[heatScore.verdict] ?? VERDICT_META.CAUTION;
  const freshness =
    FRESHNESS_META[heatScore.freshness] ?? FRESHNESS_META.unavailable;

  // 240-degree radial gauge geometry
  const radius = 76;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 240 / 360;
  const arcLength = circumference * arcFraction;
  const filledLength = arcLength * (displayScore / 100);
  const dashOffset = arcLength - filledLength;

  const subScores = [
    {
      key: "demand",
      label: "Demand Velocity",
      value: clampScore(heatScore.demandScore),
    },
    {
      key: "margin",
      label: "Margin Headroom",
      value: clampScore(heatScore.marginScore),
    },
    {
      key: "competition",
      label: "Competition Gap",
      value: clampScore(heatScore.competitionScore),
    },
    {
      key: "pain",
      label: "Buyer Pain Opportunity",
      value: clampScore(heatScore.painOpportunityScore),
    },
  ];

  return (
    <section
      className="tf-card tf-stack"
      aria-label={`Opportunity Heat Score${niche ? ` for ${niche}` : ""}`}
    >
      <div className="tf-between">
        <div>
          <h2 className="tf-card-title">
            Opportunity Heat Score{niche ? ` · ${niche}` : ""}
          </h2>
          <p className="tf-card-subtitle">
            Weighted synthesis across live marketplace demand, spread,
            competition, and buyer complaints.
          </p>
        </div>

        <div className="tf-row">
          <span className={verdict.badgeClass}>{verdict.label}</span>
          <span className={freshness.className}>
            {heatScore.freshness === "live" && <span className="tf-pulse-dot" />}
            {freshness.label}
          </span>
          <span className="tf-badge tf-badge--muted tf-mono">
            Captured {formatTimestamp(heatScore.capturedAt)}
          </span>
        </div>
      </div>

      <div className="tf-heat-grid">
        {/* Animated SVG Radial Gauge */}
        <div className="tf-gauge-wrap">
          <svg
            width="204"
            height="176"
            viewBox="0 0 204 188"
            role="img"
            aria-label={`Heat score ${targetScore} out of 100, verdict ${verdict.label}`}
          >
            <defs>
              <linearGradient id="tf-heat-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ff6b2c" />
                <stop offset="100%" stopColor={verdict.color} />
              </linearGradient>
              <filter id="tf-heat-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="4"
                  floodColor={verdict.glow}
                />
              </filter>
            </defs>

            {/* Background track arc */}
            <circle
              cx="102"
              cy="104"
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth={strokeWidth}
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeLinecap="round"
              transform="rotate(150 102 104)"
            />

            {/* Foreground active arc */}
            <circle
              cx="102"
              cy="104"
              r={radius}
              fill="none"
              stroke="url(#tf-heat-grad)"
              strokeWidth={strokeWidth}
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform="rotate(150 102 104)"
              filter="url(#tf-heat-glow)"
              style={{ transition: "stroke-dashoffset 120ms linear" }}
            />
          </svg>

          <div className="tf-gauge-center">
            <span
              className="tf-gauge-score tf-num"
              style={{ color: verdict.color }}
            >
              {displayScore}
            </span>
            <span className="tf-gauge-max tf-mono">/ 100 HEAT</span>
          </div>
        </div>

        {/* Sub-scores & Transparent Rationale */}
        <div className="tf-stack">
          <div className="tf-subscore-list">
            {subScores.map((item) => {
              const barColor = getBarColor(item.value);
              return (
                <div key={item.key} className="tf-subscore-row">
                  <div className="tf-between" style={{ fontSize: 12.5 }}>
                    <span style={{ color: "var(--tf-text-secondary)", fontWeight: 500 }}>
                      {item.label}
                    </span>
                    <span
                      className="tf-num"
                      style={{ fontWeight: 700, color: barColor }}
                    >
                      {item.value}
                    </span>
                  </div>
                  <div
                    className="tf-progress-track"
                    role="progressbar"
                    aria-valuenow={item.value}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={item.label}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${item.value}%`,
                        borderRadius: "9999px",
                        background: barColor,
                        transition: "width 520ms var(--tf-ease)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {heatScore.rationale.length > 0 && (
            <div>
              <div
                style={{
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--tf-text-dim)",
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                Transparent Score Rationale
              </div>
              <ul className="tf-rationale-list">
                {heatScore.rationale.map((line, index) => (
                  <li key={`${index}-${line.slice(0, 24)}`} className="tf-rationale-item">
                    <span className="tf-rationale-dot" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default HeatScore;
