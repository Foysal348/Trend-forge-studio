"use client";
import { sumSettledReceipts, summarizeReceiptRuns, receiptRunKey } from "@/lib/monid/receipt-totals.mjs";

import React, { useState } from "react";
import type {
  MonidHealthStatus,
  MonidPreflightItem,
  MonidReceipt,
  MonidRunStatus,
  WalletBalance,
} from "@/types/trendforge";

export interface CostReceiptProps {
  receipts: MonidReceipt[];
  preflight?: MonidPreflightItem[];
  wallet?: WalletBalance | null;
  maxCostUsd: number;
  scanSettledUsd?: number;
  budgetBlocked?: boolean;
  llmUsage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  } | null;
  isOpen: boolean;
  onToggle: () => void;
}

function safeCost(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function formatPennyUsd(value: number): string {
  const safe = safeCost(value);
  return `$${safe.toFixed(4)}`;
}

function formatElapsed(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function getRunStatusStyle(status: MonidRunStatus): {
  color: string;
  bg: string;
  border: string;
} {
  switch (status) {
    case "COMPLETED":
      return {
        color: "var(--tf-green, #10b981)",
        bg: "rgba(16, 185, 129, 0.14)",
        border: "rgba(16, 185, 129, 0.35)",
      };
    case "CACHED":
      return {
        color: "var(--tf-cyan, #06b6d4)",
        bg: "rgba(6, 182, 212, 0.14)",
        border: "rgba(6, 182, 212, 0.35)",
      };
    case "RUNNING":
    case "CREATED":
      return {
        color: "var(--tf-accent, #818cf8)",
        bg: "rgba(99, 102, 241, 0.14)",
        border: "rgba(99, 102, 241, 0.35)",
      };
    case "BLOCKED":
    case "TIMEOUT":
      return {
        color: "var(--tf-amber, #f59e0b)",
        bg: "rgba(245, 158, 11, 0.14)",
        border: "rgba(245, 158, 11, 0.35)",
      };
    case "FAILED":
    case "PROVIDER_ERROR":
    default:
      return {
        color: "var(--tf-red, #f43f5e)",
        bg: "rgba(244, 63, 94, 0.14)",
        border: "rgba(244, 63, 94, 0.35)",
      };
  }
}

function getHealthDotColor(health: MonidHealthStatus): string {
  switch (health) {
    case "healthy":
      return "var(--tf-green, #10b981)";
    case "stable":
      return "var(--tf-cyan, #06b6d4)";
    case "degraded":
      return "var(--tf-amber, #f59e0b)";
    case "unknown":
    default:
      return "var(--tf-muted, #94a3b8)";
  }
}

const ENDPOINT_ACCENTS = [
  "#06b6d4",
  "#ff6b2c",
  "#10b981",
  "#f59e0b",
  "#a855f7",
  "#38bdf8",
  "#fb7185",
];

export function CostReceipt({
  receipts,
  preflight = [],
  wallet = null,
  maxCostUsd,
  scanSettledUsd = 0,
  budgetBlocked = false,
  llmUsage = null,
  isOpen,
  onToggle,
}: CostReceiptProps) {
  const [selectedEndpointKey, setSelectedEndpointKey] = useState<string | null>(null);
  const safeMaxCostUsd = safeCost(maxCostUsd);
  const { estimatedUsd: totalEstimatedUsd, unresolvedKeys } = summarizeReceiptRuns(receipts);
  const totalActualUsd = sumSettledReceipts(receipts);
  const unreconciledCount = unresolvedKeys.size;
  const cachedCount = receipts.filter((r) => r.cached).length;
  const budgetPct =
    safeMaxCostUsd > 0 ? Math.min(100, (safeCost(scanSettledUsd) / safeMaxCostUsd) * 100) : 0;

  const handleExportAuditJson = () => {
    const exportedAt = new Date().toISOString();
    const safeTimestamp = exportedAt.replace(/[:.]/g, "-");
    const bundle = {
      schemaVersion: "trendforge-audit-receipts/v1",
      exportedAt,
      maxCostUsd: safeMaxCostUsd,
      totals: {
        callCount: receipts.length,
        cachedCount,
        unreconciledCount,
        estimatedCostUsd: Number(totalEstimatedUsd.toFixed(6)),
        settledCostUsd: Number(totalActualUsd.toFixed(6)),
      },
      wallet: wallet
        ? {
            balanceUsd:
              wallet.balanceUsd !== null && Number.isFinite(wallet.balanceUsd)
                ? wallet.balanceUsd
                : null,
            currency: wallet.currency,
            checkedAt: wallet.checkedAt,
            lowBalance: wallet.lowBalance,
          }
        : null,
      llmUsage: llmUsage
        ? {
            marginSimulatorTokens: 0,
            strategistInputTokens: safeCost(llmUsage.inputTokens),
            strategistOutputTokens: safeCost(llmUsage.outputTokens),
            strategistTotalTokens: safeCost(llmUsage.totalTokens),
          }
        : { marginSimulatorTokens: 0 },
      hashChain: receipts.map((r) => ({
        id: r.id,
        runId: r.runId,
        source: r.source,
        provider: r.provider,
        endpoint: r.endpoint,
        capturedAt: r.capturedAt,
        envelopeHash: r.envelopeHash ?? null,
        previousReceiptHash: r.previousReceiptHash ?? null,
      })),
      receipts: receipts.map((r) => ({
        ...r,
        estimatedCostUsd: safeCost(r.estimatedCostUsd),
        actualCostUsd: safeCost(r.actualCostUsd),
      })),
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trendforge-audit-receipts-${safeTimestamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className="tf-card tf-cost-receipt"
      aria-label="Monid Live Penny-Meter and Cost Receipt Drawer"
      style={{
        background: "var(--tf-card, #111622)",
        border: budgetBlocked
          ? "1px solid rgba(244, 63, 94, 0.5)"
          : "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        borderRadius: "12px",
        color: "var(--tf-text, #f1f5f9)",
        overflow: "hidden",
      }}
    >
      {/* Header Ticker */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-label={
          isOpen ? "Collapse Monid cost receipt drawer" : "Expand Monid cost receipt drawer"
        }
        style={{
          width: "100%",
          background: "transparent",
          border: "none",
          padding: "12px 16px",
          color: "inherit",
          cursor: "pointer",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          textAlign: "left",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <span
            style={{
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              color: "var(--tf-cyan, #06b6d4)",
            }}
          >
            Monid Penny-Meter
          </span>

          {/* Wallet Balance */}
          <span
            style={{
              fontSize: "12px",
              padding: "3px 9px",
              borderRadius: "999px",
              background: wallet?.lowBalance
                ? "rgba(245, 158, 11, 0.14)"
                : "rgba(148, 163, 184, 0.1)",
              border: wallet?.lowBalance
                ? "1px solid rgba(245, 158, 11, 0.35)"
                : "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
              color: wallet?.lowBalance
                ? "var(--tf-amber, #f59e0b)"
                : "var(--tf-text, #f1f5f9)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            Wallet:{" "}
            <strong>
              {wallet &&
              wallet.balanceUsd !== null &&
              Number.isFinite(wallet.balanceUsd)
                ? `$${wallet.balanceUsd.toFixed(2)}`
                : "—"}
            </strong>
          </span>

          {/* Actual vs Estimated Cost */}
          <span
            style={{
              fontSize: "12px",
              fontVariantNumeric: "tabular-nums",
              color: "var(--tf-text, #f1f5f9)",
            }}
          >
            Settled:{" "}
            <strong style={{ color: "var(--tf-green, #10b981)" }}>
              {formatPennyUsd(totalActualUsd)}
            </strong>{" "}
            <span style={{ color: "var(--tf-muted, #94a3b8)" }}>
              (Est. {formatPennyUsd(totalEstimatedUsd)} · Scan cap $
              {safeMaxCostUsd.toFixed(2)})
            </span>
          </span>

          {/* Call Count */}
          <span
            style={{
              fontSize: "12px",
              padding: "2px 8px",
              borderRadius: "999px",
              background: "rgba(99, 102, 241, 0.14)",
              color: "var(--tf-accent, #818cf8)",
              fontWeight: 600,
            }}
          >
            {receipts.length} {receipts.length === 1 ? "receipt" : "receipts"}
            {cachedCount > 0 ? ` · ${cachedCount} cached` : ""}
          </span>

          {/* LLM Token Usage Pill (openui#1078) */}
          <span
            style={{
              fontSize: "11.5px",
              padding: "2px 9px",
              borderRadius: "999px",
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.3)",
              color: "var(--tf-green, #10b981)",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            Margin: 0 LLM Tokens
            {llmUsage && Number.isFinite(llmUsage.totalTokens)
              ? ` · Strategist: ${Math.round(llmUsage.totalTokens).toLocaleString()} tokens`
              : ""}
          </span>

          {/* Unreconciled warning pill (monid#264 + PR #418) */}
          {unreconciledCount > 0 && (
            <span
              role="status"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: "999px",
                background: "rgba(245, 158, 11, 0.16)",
                border: "1px solid rgba(245, 158, 11, 0.45)",
                color: "var(--tf-amber, #f59e0b)",
              }}
            >
              {unreconciledCount} Unreconciled
            </span>
          )}

          {/* BLOCKED badge */}
          {budgetBlocked && (
            <span
              role="status"
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.06em",
                padding: "3px 9px",
                borderRadius: "999px",
                background: "rgba(244, 63, 94, 0.2)",
                border: "1px solid rgba(244, 63, 94, 0.55)",
                color: "var(--tf-red, #f43f5e)",
              }}
            >
              BLOCKED · CAP HIT
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            aria-hidden="true"
            style={{
              width: "72px",
              height: "6px",
              borderRadius: "999px",
              background: "rgba(255, 255, 255, 0.08)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${budgetPct}%`,
                height: "100%",
                background: budgetBlocked
                  ? "var(--tf-red, #f43f5e)"
                  : budgetPct > 80
                    ? "var(--tf-amber, #f59e0b)"
                    : "var(--tf-green, #10b981)",
                transition: "width 240ms ease",
              }}
            />
          </div>
          <span
            style={{
              fontSize: "12px",
              color: "var(--tf-muted, #94a3b8)",
              fontWeight: 600,
            }}
          >
            {isOpen ? "Hide Receipts ▲" : "View Receipts ▼"}
          </span>
        </div>
      </button>

      {/* Expandable Receipt Drawer */}
      {isOpen && (
        <div
          className="tf-receipt-drawer"
          style={{
            borderTop: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
            padding: "16px",
            background: "rgba(11, 15, 23, 0.55)",
          }}
        >
          {/* Preflight Health & Pricing Strip */}
          {preflight.length > 0 && (
            <div style={{ marginBottom: "16px" }}>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--tf-muted, #94a3b8)",
                  marginBottom: "8px",
                }}
              >
                Pre-flight Discovery &amp; Health ({preflight.length} endpoints)
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 220px), 1fr))",
                  gap: "8px",
                }}
              >
                {preflight.map((item, idx) => {
                  const cardKey = `${item.source}-${item.provider}-${item.endpoint}-${idx}`;
                  const isSelected = selectedEndpointKey === cardKey;
                  const accent = ENDPOINT_ACCENTS[idx % ENDPOINT_ACCENTS.length];
                  return (
                  <button
                    key={cardKey}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedEndpointKey((prev) =>
                        prev === cardKey ? null : cardKey
                      )
                    }
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      textAlign: "left",
                      cursor: "pointer",
                      color: "inherit",
                      background: isSelected
                        ? "rgba(21, 30, 48, 0.94)"
                        : "var(--tf-surface, #161c2c)",
                      border: isSelected
                        ? `1px solid ${accent}`
                        : "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
                      boxShadow: isSelected
                        ? `0 0 24px -5px ${accent}`
                        : "none",
                      transition: "border-color 180ms ease, box-shadow 180ms ease, background 180ms ease",
                      fontSize: "12px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "6px",
                      }}
                    >
                      <span style={{ fontWeight: 700, color: isSelected ? "#ffffff" : undefined }}>{item.provider}</span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "11px",
                          color: "var(--tf-muted, #94a3b8)",
                          textTransform: "capitalize",
                        }}
                      >
                        <span
                          style={{
                            width: "7px",
                            height: "7px",
                            borderRadius: "999px",
                            background: isSelected ? accent : getHealthDotColor(item.health),
                            boxShadow: isSelected ? `0 0 8px ${accent}` : "none",
                          }}
                        />
                        {item.health}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "var(--tf-muted, #94a3b8)",
                        marginTop: "2px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={item.endpoint}
                    >
                      {item.endpoint}
                    </div>
                    <div
                      style={{
                        marginTop: "6px",
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "11px",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: isSelected ? accent : "var(--tf-cyan, #06b6d4)" }}>
                        {item.billingModel} ·{" "}
                        {formatPennyUsd(item.estimatedCostUsd)}
                      </span>
                      {item.p50Ms !== null && item.p50Ms !== undefined && (
                        <span style={{ color: "var(--tf-muted, #94a3b8)" }}>
                          p50 {formatElapsed(item.p50Ms)}
                        </span>
                      )}
                    </div>
                  </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Receipts List Header + Export Audit Receipt JSON (monid#41) */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              marginBottom: "10px",
            }}
          >
            <div
              style={{
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "var(--tf-muted, #94a3b8)",
              }}
            >
              Settled Monid Call Receipts ({receipts.length})
            </div>

            <button
              type="button"
              onClick={handleExportAuditJson}
              disabled={receipts.length === 0}
              aria-label="Export Audit Receipt JSON"
              style={{
                padding: "5px 10px",
                borderRadius: "8px",
                border: "1px solid rgba(6, 182, 212, 0.35)",
                background:
                  receipts.length === 0
                    ? "rgba(148, 163, 184, 0.08)"
                    : "rgba(6, 182, 212, 0.12)",
                color:
                  receipts.length === 0
                    ? "var(--tf-muted, #94a3b8)"
                    : "var(--tf-cyan, #06b6d4)",
                fontSize: "11.5px",
                fontWeight: 600,
                cursor: receipts.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              Export Audit Receipt JSON
            </button>
          </div>

          {receipts.length === 0 ? (
            <div
              style={{
                padding: "16px",
                textAlign: "center",
                fontSize: "13px",
                color: "var(--tf-muted, #94a3b8)",
                borderRadius: "8px",
                border:
                  "1px dashed var(--tf-border, rgba(255, 255, 255, 0.1))",
              }}
            >
              No Monid calls executed yet. Run a niche scan to inspect live
              receipts.
            </div>
          ) : (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              {receipts.map((receipt, idx) => {
                const statusStyle = getRunStatusStyle(receipt.status);
                const isErrorStatus =
                  receipt.status === "FAILED" ||
                  receipt.status === "PROVIDER_ERROR" ||
                  receipt.status === "TIMEOUT" ||
                  receipt.status === "BLOCKED";
                const isUnreconciled =
                  !receipt.cached && unresolvedKeys.has(receiptRunKey(receipt));
                const recovered = !receipt.cached && (!receipt.reconciliationStatus || receipt.reconciliationStatus === "unreconciled") && !isUnreconciled;
                const showZeroBilled =
                  !isUnreconciled &&
                  (receipt.zeroBilledOnError ||
                    (isErrorStatus && safeCost(receipt.actualCostUsd) === 0));

                return (
                  <div
                    key={`${receipt.id || receipt.runId}-${idx}`}
                    className="tf-receipt-row"
                    style={{
                      padding: "12px",
                      borderRadius: "10px",
                      background: "var(--tf-surface, #161c2c)",
                      border:
                        "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <strong style={{ fontSize: "13px" }}>
                          {receipt.provider}
                        </strong>
                        <code
                          style={{
                            fontSize: "12px",
                            padding: "2px 6px",
                            borderRadius: "6px",
                            background: "rgba(11, 15, 23, 0.7)",
                            color: "var(--tf-cyan, #06b6d4)",
                          }}
                        >
                          {receipt.endpoint}
                        </code>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: "999px",
                            color: statusStyle.color,
                            background: statusStyle.bg,
                            border: `1px solid ${statusStyle.border}`,
                          }}
                        >
                          {receipt.status}
                        </span>
                        {receipt.providerHttpStatus !== null &&
                          receipt.providerHttpStatus !== undefined && (
                            <span
                              style={{
                                fontSize: "11px",
                                padding: "2px 7px",
                                borderRadius: "6px",
                                background: "rgba(148, 163, 184, 0.12)",
                                color:
                                  receipt.providerHttpStatus >= 400
                                    ? "var(--tf-red, #f43f5e)"
                                    : "var(--tf-muted, #94a3b8)",
                                fontVariantNumeric: "tabular-nums",
                              }}
                            >
                              HTTP {receipt.providerHttpStatus}
                            </span>
                          )}
                        {showZeroBilled && (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "999px",
                              background: "rgba(16, 185, 129, 0.14)",
                              border: "1px solid rgba(16, 185, 129, 0.35)",
                              color: "var(--tf-green, #10b981)",
                            }}
                          >
                            $0 billed on error
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          fontSize: "12px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        <span style={{ color: "var(--tf-muted, #94a3b8)" }}>
                          Est: {formatPennyUsd(receipt.estimatedCostUsd)}
                        </span>
                        <span style={{ color: "var(--tf-muted, #94a3b8)" }}>
                          →
                        </span>
                        {isUnreconciled ? (
                          <span
                            role="status"
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "999px",
                              background: "rgba(245, 158, 11, 0.16)",
                              border: "1px solid rgba(245, 158, 11, 0.45)",
                              color: "var(--tf-amber, #f59e0b)",
                            }}
                          >
                            Unreconciled — Check Wallet
                          </span>
                        ) : recovered ? (
                          <span style={{color:"var(--tf-cyan, #06b6d4)"}}>Reconciled by later receipt</span>
                        ) : (
                          <strong style={{ color: "var(--tf-green, #10b981)" }}>
                            Actual: {formatPennyUsd(receipt.actualCostUsd)}
                          </strong>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        fontSize: "11px",
                        color: "var(--tf-muted, #94a3b8)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "10px",
                          alignItems: "center",
                        }}
                      >
                        <span title={receipt.runId}>
                          runId:{" "}
                          <code style={{ color: "var(--tf-text, #f1f5f9)" }}>
                            {receipt.runId}
                          </code>
                        </span>
                        {receipt.envelopeHash && (
                          <span
                            title={`SHA-256 envelope hash: ${receipt.envelopeHash}${receipt.previousReceiptHash ? ` (prev: ${receipt.previousReceiptHash.slice(0, 8)})` : ""}`}
                            style={{
                              padding: "1px 6px",
                              borderRadius: "6px",
                              background: "rgba(99, 102, 241, 0.12)",
                              border: "1px solid rgba(99, 102, 241, 0.28)",
                              color: "#a5b4fc",
                              fontFamily: "var(--tf-font-mono, monospace)",
                              fontSize: "10.5px",
                            }}
                          >
                            sha256: {receipt.envelopeHash.slice(0, 8)}
                          </span>
                        )}
                        <span>Model: {receipt.billingModel}</span>
                        <span>Latency: {formatElapsed(receipt.elapsedMs)}</span>
                        <span>Items: {receipt.itemCount}</span>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        {receipt.failoverFrom && (
                          <span style={{ color: "var(--tf-amber, #f59e0b)" }}>
                            Failover from {receipt.failoverFrom}
                          </span>
                        )}
                        <span
                          style={{
                            padding: "1px 7px",
                            borderRadius: "999px",
                            background: receipt.cached
                              ? "rgba(6, 182, 212, 0.14)"
                              : "rgba(16, 185, 129, 0.12)",
                            color: receipt.cached
                              ? "var(--tf-cyan, #06b6d4)"
                              : "var(--tf-green, #10b981)",
                            fontWeight: 600,
                          }}
                        >
                          {receipt.cached
                            ? `Cached${receipt.cacheAgeSec !== undefined ? ` · ${receipt.cacheAgeSec}s ago` : ""}`
                            : "Live"}
                        </span>
                      </div>
                    </div>

                    {receipt.errorMessage && (
                      <div
                        style={{
                          fontSize: "12px",
                          color: "var(--tf-red, #f43f5e)",
                          background: "rgba(244, 63, 94, 0.08)",
                          padding: "6px 10px",
                          borderRadius: "6px",
                        }}
                      >
                        {receipt.errorMessage}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default CostReceipt;
