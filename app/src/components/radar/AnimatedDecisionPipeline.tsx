"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import type { MonidReceipt, RunStepProgress } from "@/types/trendforge";

export interface AnimatedDecisionPipelineProps {
  steps: RunStepProgress[];
  receipts: MonidReceipt[];
  isRunning?: boolean;
}

export function AnimatedDecisionPipeline({
  steps,
  receipts,
  isRunning = false,
}: AnimatedDecisionPipelineProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (steps.length === 0) return null;

  return (
    <section
      className="tf-card"
      style={{
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <span
          style={{
            fontSize: "0.76rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: "#94a3b8",
          }}
        >
          Live Stage Trace ({steps.filter((s) => s.status === "done" || s.status === "cached").length}/{steps.length} complete)
        </span>
        {isRunning ? (
          <span style={{ fontSize: "0.74rem", color: "#ff8c5a", display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Loader2 size={13} className="tf-spin" />
            Parallel waves active…
          </span>
        ) : null}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "8px",
        }}
      >
        {steps.map((step) => {
          const receipt = receipts.find((r) => r.source === step.source);
          const isOpen = expandedId === step.id;
          const color =
            step.status === "done" || step.status === "cached"
              ? "#10b981"
              : step.status === "running"
                ? "#06b6d4"
                : step.status === "blocked" || step.status === "error"
                  ? "#f43f5e"
                  : "#64748b";

          return (
            <div
              key={step.id}
              style={{
                borderRadius: "10px",
                background: "rgba(9, 11, 16, 0.72)",
                border: `1px solid ${isOpen ? color : "rgba(255,255,255,0.08)"}`,
                padding: "10px 12px",
              }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpandedId(isOpen ? null : step.id)}
                style={{
                  width: "100%",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  textAlign: "left",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                  {step.status === "done" || step.status === "cached" ? (
                    <CheckCircle2 size={15} color={color} />
                  ) : step.status === "running" ? (
                    <Loader2 size={15} color={color} className="tf-spin" />
                  ) : step.status === "blocked" ? (
                    <ShieldAlert size={15} color={color} />
                  ) : step.status === "error" ? (
                    <AlertTriangle size={15} color={color} />
                  ) : (
                    <Clock size={15} color={color} />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        color: "#f1f5f9",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {step.label}
                    </div>
                    <div
                      style={{
                        fontSize: "0.72rem",
                        color: "#94a3b8",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {step.detail || step.status}
                    </div>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp size={14} color="#94a3b8" />
                ) : (
                  <ChevronDown size={14} color="#94a3b8" />
                )}
              </button>

              {isOpen ? (
                receipt ? (
                  <div
                    className="tf-num"
                    style={{
                      marginTop: "8px",
                      paddingTop: "8px",
                      borderTop: "1px solid rgba(255,255,255,0.07)",
                      fontSize: "0.72rem",
                      color: "#cbd5e1",
                      display: "flex",
                      flexDirection: "column",
                      gap: "3px",
                    }}
                  >
                    <div>Run ID: {receipt.runId}</div>
                    <div>
                      Provider HTTP: {receipt.providerHttpStatus ?? "—"} ·{" "}
                      {receipt.elapsedMs}ms
                    </div>
                    <div>
                      Est ${receipt.estimatedCostUsd.toFixed(4)} → Actual{" "}
                      <strong style={{ color: "#34d399" }}>
                        ${receipt.actualCostUsd.toFixed(4)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      marginTop: "8px",
                      paddingTop: "8px",
                      borderTop: "1px solid rgba(255,255,255,0.07)",
                      fontSize: "0.72rem",
                      color: "#94a3b8",
                    }}
                  >
                    Waiting for Monid settlement receipt…
                  </div>
                )
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default AnimatedDecisionPipeline;
