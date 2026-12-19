"use client";

import React from "react";
import type {
  FreshnessState,
  MatchStatus,
  WatchlistDelta,
  WatchlistItem,
} from "@/types/trendforge";

export interface WatchlistPanelProps {
  items: WatchlistItem[];
  refreshingId?: string | null;
  onRefreshItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onSelectItem?: (item: WatchlistItem) => void;
}

function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Unknown";
  }
  return `$${value.toFixed(2)}`;
}

function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Unknown";
  }
  return `${value.toFixed(1)}%`;
}

function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function getFreshnessStyle(freshness: FreshnessState): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  switch (freshness) {
    case "live":
      return {
        label: "Live",
        color: "var(--tf-green, #10b981)",
        bg: "rgba(16, 185, 129, 0.14)",
        border: "rgba(16, 185, 129, 0.35)",
      };
    case "cached":
      return {
        label: "Cached",
        color: "var(--tf-cyan, #06b6d4)",
        bg: "rgba(6, 182, 212, 0.14)",
        border: "rgba(6, 182, 212, 0.35)",
      };
    case "stale":
      return {
        label: "Stale",
        color: "var(--tf-amber, #f59e0b)",
        bg: "rgba(245, 158, 11, 0.14)",
        border: "rgba(245, 158, 11, 0.35)",
      };
    case "unavailable":
    default:
      return {
        label: "Unavailable",
        color: "var(--tf-red, #f43f5e)",
        bg: "rgba(244, 63, 94, 0.14)",
        border: "rgba(244, 63, 94, 0.35)",
      };
  }
}

function getMatchBadge(status: MatchStatus): {
  label: string;
  color: string;
  bg: string;
} {
  switch (status) {
    case "MATCH_CONFIRMED":
      return {
        label: "Confirmed Match",
        color: "var(--tf-green, #10b981)",
        bg: "rgba(16, 185, 129, 0.12)",
      };
    case "MATCH_POSSIBLE":
      return {
        label: "Possible Match",
        color: "var(--tf-amber, #f59e0b)",
        bg: "rgba(245, 158, 11, 0.12)",
      };
    case "NOT_COMPARABLE":
    default:
      return {
        label: "Not Comparable",
        color: "var(--tf-red, #f43f5e)",
        bg: "rgba(244, 63, 94, 0.12)",
      };
  }
}

interface DeltaPillProps {
  label: string;
  value: number | null;
  unit: "usd" | "pct" | "pts";
  /** If true, a negative delta is good (e.g. wholesale cost dropped). */
  invertColor?: boolean;
}

function DeltaPill({ label, value, unit, invertColor = false }: DeltaPillProps) {
  if (value === null || Number.isNaN(value)) {
    return (
      <div
        className="tf-delta-pill"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "2px",
          padding: "8px 10px",
          borderRadius: "8px",
          background: "rgba(148, 163, 184, 0.08)",
          border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            color: "var(--tf-muted, #94a3b8)",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {label}
        </span>
        <span
          style={{
            fontSize: "13px",
            fontWeight: 600,
            color: "var(--tf-muted, #94a3b8)",
          }}
        >
          N/A
        </span>
      </div>
    );
  }

  const isZero = Math.abs(value) < 0.005;
  const isPositive = value > 0;
  const isFavorable = invertColor ? !isPositive : isPositive;

  const color = isZero
    ? "var(--tf-muted, #94a3b8)"
    : isFavorable
      ? "var(--tf-green, #10b981)"
      : "var(--tf-red, #f43f5e)";

  const bg = isZero
    ? "rgba(148, 163, 184, 0.08)"
    : isFavorable
      ? "rgba(16, 185, 129, 0.12)"
      : "rgba(244, 63, 94, 0.12)";

  const border = isZero
    ? "var(--tf-border, rgba(255, 255, 255, 0.08))"
    : isFavorable
      ? "rgba(16, 185, 129, 0.32)"
      : "rgba(244, 63, 94, 0.32)";

  const sign = isPositive ? "+" : value < 0 ? "-" : "";
  const abs = Math.abs(value);
  let formatted = "";
  if (isZero) {
    formatted = "No change";
  } else if (unit === "usd") {
    formatted = `${sign}$${abs.toFixed(2)}`;
  } else if (unit === "pct") {
    formatted = `${sign}${abs.toFixed(1)}pp`;
  } else {
    formatted = `${sign}${abs.toFixed(0)} pts`;
  }

  return (
    <div
      className="tf-delta-pill"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "2px",
        padding: "8px 10px",
        borderRadius: "8px",
        background: bg,
        border: `1px solid ${border}`,
      }}
    >
      <span
        style={{
          fontSize: "11px",
          color: "var(--tf-muted, #94a3b8)",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: "13px",
          fontWeight: 700,
          color,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {formatted}
      </span>
    </div>
  );
}

function DeltaSection({ delta }: { delta: WatchlistDelta }) {
  if (!delta.hasComparableData) {
    return (
      <div
        role="alert"
        className="tf-watchlist-warning"
        style={{
          marginTop: "12px",
          padding: "10px 12px",
          borderRadius: "10px",
          background: "rgba(245, 158, 11, 0.12)",
          border: "1px solid rgba(245, 158, 11, 0.35)",
          color: "var(--tf-amber, #f59e0b)",
          fontSize: "12px",
          lineHeight: 1.5,
          display: "flex",
          alignItems: "flex-start",
          gap: "8px",
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ flexShrink: 0, marginTop: "2px" }}
          aria-hidden="true"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <div>
          <strong style={{ display: "block", marginBottom: "2px" }}>
            Comparable Diff Unavailable
          </strong>
          <span style={{ color: "var(--tf-text, #f1f5f9)", opacity: 0.9 }}>
            {delta.summary ||
              "Latest snapshot is missing comparable live fields (stale or unavailable). Never treating missing data as unchanged."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="tf-watchlist-delta"
      style={{
        marginTop: "12px",
        padding: "12px",
        borderRadius: "10px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "6px",
          marginBottom: "10px",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: "var(--tf-cyan, #06b6d4)",
          }}
        >
          Before → After Snapshot Diff
        </span>
        <span
          style={{
            fontSize: "11px",
            color: "var(--tf-muted, #94a3b8)",
          }}
        >
          {formatTimestamp(delta.fromCapturedAt)} →{" "}
          {formatTimestamp(delta.toCapturedAt)}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(115px, 1fr))",
          gap: "8px",
        }}
      >
        <DeltaPill
          label="Retail Δ"
          value={delta.retailPriceDeltaUsd}
          unit="usd"
        />
        <DeltaPill
          label="Wholesale Δ"
          value={delta.wholesalePriceDeltaUsd}
          unit="usd"
          invertColor
        />
        <DeltaPill label="Margin Δ" value={delta.marginDeltaPct} unit="pct" />
        <DeltaPill label="Heat Δ" value={delta.heatScoreDelta} unit="pts" />
      </div>

      {delta.summary && (
        <p
          style={{
            margin: "10px 0 0",
            fontSize: "12px",
            color: "var(--tf-muted, #94a3b8)",
            lineHeight: 1.45,
          }}
        >
          {delta.summary}
        </p>
      )}
    </div>
  );
}

export function WatchlistPanel({
  items,
  refreshingId = null,
  onRefreshItem,
  onRemoveItem,
  onSelectItem,
}: WatchlistPanelProps) {
  return (
    <section
      className="tf-card tf-watchlist-panel"
      aria-label="SKU Watchlist and Snapshot Diff"
      style={{
        background: "var(--tf-card, #111622)",
        border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        borderRadius: "14px",
        padding: "20px",
        color: "var(--tf-text, #f1f5f9)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <h2
              style={{
                margin: 0,
                fontSize: "18px",
                fontWeight: 700,
                letterSpacing: "-0.01em",
              }}
            >
              Watchlist &amp; Snapshot Diff
            </h2>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 600,
                padding: "2px 9px",
                borderRadius: "999px",
                background: "rgba(99, 102, 241, 0.16)",
                color: "var(--tf-accent, #818cf8)",
                border: "1px solid rgba(99, 102, 241, 0.3)",
              }}
            >
              {items.length} {items.length === 1 ? "SKU" : "SKUs"}
            </span>
          </div>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: "13px",
              color: "var(--tf-muted, #94a3b8)",
            }}
          >
            Immutable dated snapshots with live Before → After price, margin,
            and heat-score deltas.
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div
          style={{
            padding: "32px 20px",
            textAlign: "center",
            borderRadius: "12px",
            border: "1px dashed var(--tf-border, rgba(255, 255, 255, 0.12))",
            background: "rgba(15, 23, 42, 0.35)",
          }}
        >
          <p
            style={{
              margin: "0 0 6px",
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--tf-text, #f1f5f9)",
            }}
          >
            No SKUs saved to your watchlist yet
          </p>
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              color: "var(--tf-muted, #94a3b8)",
            }}
          >
            Save any validated product from the Arbitrage Matrix to capture a
            dated baseline snapshot and track live changes.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
            gap: "14px",
          }}
        >
          {items.map((item) => {
            const snapshots = item.snapshots ?? [];
            const latest =
              snapshots.length > 0
                ? snapshots[snapshots.length - 1]
                : null;
            const freshness = getFreshnessStyle(
              latest ? latest.freshness : "unavailable"
            );
            const matchBadge = getMatchBadge(item.matchStatus);
            const isRefreshing = refreshingId === item.id;
            const platformLabel =
              item.retailPlatform === "tiktok_shop" ? "TikTok Shop" : "Amazon";

            return (
              <article
                key={item.id}
                className="tf-watchlist-card"
                style={{
                  background: "var(--tf-surface, #161c2c)",
                  border:
                    "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
                  borderRadius: "12px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  {/* Top meta badges */}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "6px",
                      marginBottom: "10px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "6px",
                        alignItems: "center",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: "rgba(99, 102, 241, 0.14)",
                          color: "var(--tf-accent, #818cf8)",
                        }}
                      >
                        {platformLabel}
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: matchBadge.bg,
                          color: matchBadge.color,
                        }}
                      >
                        {matchBadge.label}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: freshness.bg,
                        color: freshness.color,
                        border: `1px solid ${freshness.border}`,
                      }}
                    >
                      {freshness.label}
                    </span>
                  </div>

                  {/* Header with optional thumbnail */}
                  <div
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                    }}
                  >
                    {isSafeImageUrl(item.imageUrl) && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        style={{
                          width: "48px",
                          height: "48px",
                          borderRadius: "8px",
                          objectFit: "cover",
                          flexShrink: 0,
                          border:
                            "1px solid var(--tf-border, rgba(255, 255, 255, 0.1))",
                          background: "#0b0f17",
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      {onSelectItem ? (
                        <button
                          type="button"
                          onClick={() => onSelectItem(item)}
                          aria-label={`Inspect ${item.title}`}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            margin: 0,
                            textAlign: "left",
                            color: "var(--tf-text, #f1f5f9)",
                            fontSize: "14px",
                            fontWeight: 700,
                            lineHeight: 1.35,
                            cursor: "pointer",
                          }}
                        >
                          {item.title}
                        </button>
                      ) : (
                        <h3
                          style={{
                            margin: 0,
                            fontSize: "14px",
                            fontWeight: 700,
                            lineHeight: 1.35,
                            color: "var(--tf-text, #f1f5f9)",
                          }}
                        >
                          {item.title}
                        </h3>
                      )}
                      <div
                        style={{
                          marginTop: "4px",
                          fontSize: "12px",
                          color: "var(--tf-muted, #94a3b8)",
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "8px",
                        }}
                      >
                        <span>Niche: {item.niche}</span>
                        <span>•</span>
                        <span>
                          {snapshots.length}{" "}
                          {snapshots.length === 1
                            ? "snapshot"
                            : "snapshots"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Latest Snapshot Metrics */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(72px, 1fr))",
                      gap: "8px",
                      marginTop: "14px",
                      padding: "10px",
                      borderRadius: "10px",
                      background: "rgba(11, 15, 23, 0.6)",
                      border:
                        "1px solid var(--tf-border, rgba(255, 255, 255, 0.06))",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: "var(--tf-muted, #94a3b8)",
                          textTransform: "uppercase",
                        }}
                      >
                        Retail
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          marginTop: "2px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {formatUsd(latest?.retailPriceUsd)}
                      </div>
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: "var(--tf-muted, #94a3b8)",
                          textTransform: "uppercase",
                        }}
                      >
                        1688 Cost
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          marginTop: "2px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {formatUsd(latest?.wholesalePriceUsd)}
                      </div>
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: "var(--tf-muted, #94a3b8)",
                          textTransform: "uppercase",
                        }}
                      >
                        Margin
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          marginTop: "2px",
                          fontVariantNumeric: "tabular-nums",
                          color:
                            latest?.contributionMarginPct !== null &&
                            latest?.contributionMarginPct !== undefined
                              ? latest.contributionMarginPct > 0
                                ? "var(--tf-green, #10b981)"
                                : "var(--tf-red, #f43f5e)"
                              : "var(--tf-muted, #94a3b8)",
                        }}
                      >
                        {formatPct(latest?.contributionMarginPct)}
                      </div>
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: "var(--tf-muted, #94a3b8)",
                          textTransform: "uppercase",
                        }}
                      >
                        Heat
                      </div>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          marginTop: "2px",
                          fontVariantNumeric: "tabular-nums",
                          color: "var(--tf-cyan, #06b6d4)",
                        }}
                      >
                        {latest ? `${latest.heatScore}/100` : "—"}
                      </div>
                    </div>
                  </div>

                  {/* Timestamps */}
                  <div
                    style={{
                      marginTop: "8px",
                      fontSize: "11px",
                      color: "var(--tf-muted, #94a3b8)",
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "6px",
                    }}
                  >
                    <span>Saved {formatTimestamp(item.createdAt)}</span>
                    {latest && (
                      <span>
                        Latest capture: {formatTimestamp(latest.capturedAt)}
                      </span>
                    )}
                  </div>

                  {/* Before -> After Delta */}
                  {item.latestDelta ? (
                    <DeltaSection delta={item.latestDelta} />
                  ) : (
                    <div
                      style={{
                        marginTop: "12px",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        background: "rgba(99, 102, 241, 0.08)",
                        border: "1px solid rgba(99, 102, 241, 0.2)",
                        fontSize: "12px",
                        color: "var(--tf-muted, #94a3b8)",
                      }}
                    >
                      Baseline snapshot recorded. Click{" "}
                      <strong style={{ color: "var(--tf-text, #f1f5f9)" }}>
                        Refresh Snapshot
                      </strong>{" "}
                      to pull live Monid data and compute Before → After deltas.
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginTop: "14px",
                    paddingTop: "12px",
                    borderTop:
                      "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onRefreshItem(item.id)}
                    disabled={isRefreshing}
                    aria-label={`Refresh snapshot for ${item.title}`}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid rgba(99, 102, 241, 0.45)",
                      background: isRefreshing
                        ? "rgba(99, 102, 241, 0.15)"
                        : "var(--tf-accent, #6366f1)",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: isRefreshing ? "wait" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="23 4 23 10 17 10" />
                      <polyline points="1 20 1 14 7 14" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                    {isRefreshing ? "Refreshing…" : "Refresh Snapshot"}
                  </button>

                  {onSelectItem && (
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      aria-label={`Open ${item.title} in simulator`}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border:
                          "1px solid var(--tf-border, rgba(255, 255, 255, 0.12))",
                        background: "transparent",
                        color: "var(--tf-text, #f1f5f9)",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Open
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.title} from watchlist`}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "8px",
                      border: "1px solid rgba(244, 63, 94, 0.28)",
                      background: "rgba(244, 63, 94, 0.08)",
                      color: "var(--tf-red, #f43f5e)",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default WatchlistPanel;
