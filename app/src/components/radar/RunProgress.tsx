"use client";

import React, { useEffect, useState } from "react";
import type {
  CreativeModality,
  RunStepProgress,
  SourcePlatform,
} from "@/types/trendforge";

export interface RunProgressProps {
  steps: RunStepProgress[];
  totalElapsedMs: number;
  maxCostUsd: number;
  spentUsd: number;
  title?: string;
  isRunning?: boolean;
}

const SOURCE_LABELS: Record<SourcePlatform | CreativeModality, string> = {
  tiktok_shop: "TikTok Shop",
  amazon: "Amazon",
  "1688": "1688 Wholesale",
  reddit: "Reddit",
  brief: "Ad Brief",
  image: "MiniMax Image",
  voice: "ElevenLabs Voice",
  video: "HeyGen Video",
};

function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0.0s";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) return "$0.00";
  if (amount > 0 && amount < 0.01) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(3)}`;
}

function StepStatusIcon({ status }: { status: RunStepProgress["status"] }) {
  if (status === "running") {
    return (
      <span
        className="tf-step-icon"
        style={{ background: "var(--tf-cyan-soft)" }}
        aria-hidden="true"
      >
        <span className="tf-spinner" />
      </span>
    );
  }
  if (status === "done") {
    return (
      <span
        className="tf-step-icon"
        style={{ background: "var(--tf-emerald-soft)", color: "#34d399" }}
        aria-hidden="true"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    );
  }
  if (status === "cached") {
    return (
      <span
        className="tf-step-icon"
        style={{ background: "var(--tf-amber-soft)", color: "#fbbf24" }}
        aria-hidden="true"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      </span>
    );
  }
  if (status === "error" || status === "blocked") {
    return (
      <span
        className="tf-step-icon"
        style={{ background: "var(--tf-rose-soft)", color: "#fb7185" }}
        aria-hidden="true"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </span>
    );
  }
  return (
    <span
      className="tf-step-icon"
      style={{ background: "rgba(255,255,255,0.06)", color: "var(--tf-text-dim)" }}
      aria-hidden="true"
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: "currentColor",
        }}
      />
    </span>
  );
}

function getStatusBadge(status: RunStepProgress["status"]): {
  label: string;
  className: string;
} {
  switch (status) {
    case "running":
      return { label: "Live", className: "tf-badge tf-badge--live" };
    case "done":
      return { label: "Done", className: "tf-badge tf-badge--emerald" };
    case "cached":
      return { label: "Cached", className: "tf-badge tf-badge--cached" };
    case "error":
      return { label: "Error", className: "tf-badge tf-badge--rose" };
    case "blocked":
      return { label: "Blocked", className: "tf-badge tf-badge--rose" };
    default:
      return { label: "Queued", className: "tf-badge tf-badge--muted" };
  }
}

export function RunProgress({
  steps,
  totalElapsedMs,
  maxCostUsd,
  spentUsd,
  title = "Live Monid Pipeline",
  isRunning,
}: RunProgressProps) {
  const hasRunningStep =
    typeof isRunning === "boolean"
      ? isRunning
      : steps.some((s) => s.status === "running");

  const [tickDeltaMs, setTickDeltaMs] = useState(0);

  useEffect(() => {
    if (!hasRunningStep) return;
    const started = Date.now();
    const frame = window.requestAnimationFrame(() => setTickDeltaMs(0));
    const timer = window.setInterval(() => {
      setTickDeltaMs(Date.now() - started);
    }, 200);
    return () => { window.cancelAnimationFrame(frame); window.clearInterval(timer); };
  }, [hasRunningStep, totalElapsedMs]);

  const displayElapsedMs = hasRunningStep
    ? totalElapsedMs + tickDeltaMs
    : totalElapsedMs;

  const completedCount = steps.filter(
    (s) =>
      s.status === "done" ||
      s.status === "cached" ||
      s.status === "error" ||
      s.status === "blocked"
  ).length;

  const completionPct =
    steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  const costPct =
    maxCostUsd > 0 ? Math.min(100, Math.round((spentUsd / maxCostUsd) * 100)) : 0;
  const isOverCap = maxCostUsd > 0 && spentUsd >= maxCostUsd;
  const isNearCap = maxCostUsd > 0 && costPct >= 80 && !isOverCap;

  const hasFastSourcesDone = steps.some(
    (s) =>
      s.source !== "amazon" && (s.status === "done" || s.status === "cached")
  );
  const amazonStillRunning = steps.some(
    (s) => s.source === "amazon" && s.status === "running"
  );

  return (
    <section
      className="tf-card tf-stack"
      aria-label="Monid execution progress"
      aria-live="polite"
    >
      <div className="tf-between">
        <div className="tf-row">
          <span
            className={
              hasRunningStep
                ? "tf-badge tf-badge--live"
                : "tf-badge tf-badge--emerald"
            }
          >
            {hasRunningStep && <span className="tf-pulse-dot" />}
            {hasRunningStep ? "Running" : "Complete"}
          </span>
          <h2 className="tf-card-title">{title}</h2>
        </div>

        <div className="tf-row">
          <span className="tf-badge tf-badge--muted tf-num">
            {completedCount}/{steps.length} sources
          </span>
          <span className="tf-badge tf-badge--cyan tf-mono">
            {formatDuration(displayElapsedMs)}
          </span>
          <span
            className={`tf-badge tf-mono ${
              isOverCap
                ? "tf-badge--rose"
                : isNearCap
                  ? "tf-badge--amber"
                  : "tf-badge--emerald"
            }`}
          >
            {formatUsd(spentUsd)} / ${maxCostUsd.toFixed(2)} cap
          </span>
        </div>
      </div>

      {/* Overall & Budget Progress Bars */}
      <div className="tf-grid-2">
        <div className="tf-stack-sm" style={{ gap: 6 }}>
          <div className="tf-between" style={{ fontSize: 12 }}>
            <span className="tf-muted">Pipeline Progress</span>
            <span className="tf-num" style={{ fontWeight: 600 }}>
              {completionPct}%
            </span>
          </div>
          <div
            className="tf-progress-track"
            role="progressbar"
            aria-valuenow={completionPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Pipeline completion"
          >
            <div
              className={`tf-progress-fill ${
                completionPct === 100 ? "tf-progress-fill--emerald" : ""
              }`}
              style={{ width: `${Math.max(hasRunningStep ? 8 : 0, completionPct)}%` }}
            />
          </div>
        </div>

        <div className="tf-stack-sm" style={{ gap: 6 }}>
          <div className="tf-between" style={{ fontSize: 12 }}>
            <span className="tf-muted">Run Budget Meter</span>
            <span className="tf-num" style={{ fontWeight: 600 }}>
              {costPct}% of cap
            </span>
          </div>
          <div
            className="tf-progress-track"
            role="progressbar"
            aria-valuenow={costPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Budget usage"
          >
            <div
              className={`tf-progress-fill ${
                isOverCap
                  ? "tf-progress-fill--rose"
                  : isNearCap
                    ? "tf-progress-fill--amber"
                    : "tf-progress-fill--emerald"
              }`}
              style={{ width: `${costPct}%` }}
            />
          </div>
        </div>
      </div>

      {amazonStillRunning && hasFastSourcesDone && (
        <div className="tf-alert tf-alert--cyan">
          <span style={{ fontWeight: 700 }}>Streaming fast sources first:</span>
          <span>
            Amazon live search takes ~57s on average — TikTok Shop, 1688, and
            Reddit results are already available below while Amazon finishes.
          </span>
        </div>
      )}

      {/* Per-source step cards */}
      <div className="tf-step-list">
        {steps.map((step) => {
          const badge = getStatusBadge(step.status);
          const sourceLabel = SOURCE_LABELS[step.source] ?? step.source;
          return (
            <div
              key={step.id}
              className={`tf-step-item tf-step-item--${step.status}`}
            >
              <StepStatusIcon status={step.status} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="tf-between" style={{ gap: 8 }}>
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: 13,
                      color: "var(--tf-text)",
                    }}
                    className="tf-truncate"
                  >
                    {step.label || sourceLabel}
                  </span>
                  <span className={badge.className}>{badge.label}</span>
                </div>

                {step.detail && (
                  <p
                    style={{
                      fontSize: 12,
                      color: "var(--tf-text-muted)",
                      marginTop: 4,
                    }}
                  >
                    {step.detail}
                  </p>
                )}

                <div
                  className="tf-row"
                  style={{
                    marginTop: 6,
                    fontSize: 11,
                    color: "var(--tf-text-dim)",
                  }}
                >
                  <span>{sourceLabel}</span>
                  {typeof step.elapsedMs === "number" && (
                    <span className="tf-mono">
                      · {formatDuration(step.elapsedMs)}
                    </span>
                  )}
                  {typeof step.costUsd === "number" && (
                    <span className="tf-mono">
                      · {formatUsd(step.costUsd)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default RunProgress;
