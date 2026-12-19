"use client";

import React, { useState } from "react";
import type {
  EvidenceItem,
  FreshnessState,
  SourcePlatform,
} from "@/types/trendforge";

export interface EvidencePanelProps {
  evidence: EvidenceItem[];
  filterSource?: SourcePlatform | "all";
  onFilterChange?: (s: SourcePlatform | "all") => void;
}

const PLATFORM_META: Record<
  SourcePlatform,
  { label: string; color: string; bg: string }
> = {
  tiktok_shop: {
    label: "TikTok Shop",
    color: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.14)",
  },
  amazon: {
    label: "Amazon",
    color: "#fbbf24",
    bg: "rgba(251, 191, 36, 0.14)",
  },
  "1688": {
    label: "1688 Wholesale",
    color: "#fb923c",
    bg: "rgba(251, 146, 60, 0.14)",
  },
  reddit: {
    label: "Reddit",
    color: "#f87171",
    bg: "rgba(248, 113, 113, 0.14)",
  },
};

const FILTER_OPTIONS: Array<SourcePlatform | "all"> = [
  "all",
  "tiktok_shop",
  "amazon",
  "1688",
  "reddit",
];

/** Strictly validates http:// or https:// URLs and strips credentials / sensitive fragments (guards openui#1962, #1827, monid#211). */
function getSafeHttpUrl(rawUrl: string): { safeUrl: string; host: string } | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    parsed.username = "";
    parsed.password = "";
    if (
      parsed.hash &&
      /(?:token|key|secret|auth|sig)/i.test(parsed.hash)
    ) {
      parsed.hash = "";
    }
    return {
      safeUrl: parsed.toString(),
      host: parsed.hostname.replace(/^www\./, ""),
    };
  } catch {
    return null;
  }
}

function getFreshnessBadge(freshness: FreshnessState): {
  label: string;
  color: string;
  bg: string;
} {
  switch (freshness) {
    case "live":
      return {
        label: "Live",
        color: "var(--tf-green, #10b981)",
        bg: "rgba(16, 185, 129, 0.14)",
      };
    case "cached":
      return {
        label: "Cached",
        color: "var(--tf-cyan, #06b6d4)",
        bg: "rgba(6, 182, 212, 0.14)",
      };
    case "stale":
      return {
        label: "Stale",
        color: "var(--tf-amber, #f59e0b)",
        bg: "rgba(245, 158, 11, 0.14)",
      };
    case "unavailable":
    default:
      return {
        label: "Unavailable",
        color: "var(--tf-red, #f43f5e)",
        bg: "rgba(244, 63, 94, 0.14)",
      };
  }
}

function formatCaptureTime(iso: string): string {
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

export function EvidencePanel({
  evidence,
  filterSource,
  onFilterChange,
}: EvidencePanelProps) {
  const [internalFilter, setInternalFilter] = useState<SourcePlatform | "all">(
    "all"
  );
  const activeFilter = filterSource ?? internalFilter;

  const handleFilterSelect = (next: SourcePlatform | "all") => {
    if (onFilterChange) {
      onFilterChange(next);
    } else {
      setInternalFilter(next);
    }
  };

  const filteredEvidence =
    activeFilter === "all"
      ? evidence
      : evidence.filter((item) => item.source === activeFilter);

  const countBySource = (source: SourcePlatform | "all"): number => {
    if (source === "all") return evidence.length;
    return evidence.filter((item) => item.source === source).length;
  };

  return (
    <section
      className="tf-card tf-evidence-panel"
      aria-label="Structured Source Evidence Drawer"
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
          marginBottom: "14px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 700 }}>
            Source Evidence ({filteredEvidence.length})
          </h2>
          <p
            style={{
              margin: "3px 0 0",
              fontSize: "12px",
              color: "var(--tf-muted, #94a3b8)",
            }}
          >
            Verified live Monid endpoints with region, capture timestamp, and
            sanitized external links.
          </p>
        </div>

        {/* Filter pills */}
        <div
          role="tablist"
          aria-label="Filter evidence by source platform"
          style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = activeFilter === option;
            const label =
              option === "all" ? "All" : PLATFORM_META[option].label;
            const count = countBySource(option);
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleFilterSelect(option)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "999px",
                  border: isSelected
                    ? "1px solid rgba(99, 102, 241, 0.55)"
                    : "1px solid var(--tf-border, rgba(255, 255, 255, 0.1))",
                  background: isSelected
                    ? "rgba(99, 102, 241, 0.2)"
                    : "var(--tf-surface, #161c2c)",
                  color: isSelected
                    ? "#ffffff"
                    : "var(--tf-muted, #94a3b8)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filteredEvidence.length === 0 ? (
        <div
          style={{
            padding: "24px",
            textAlign: "center",
            borderRadius: "10px",
            border: "1px dashed var(--tf-border, rgba(255, 255, 255, 0.12))",
            color: "var(--tf-muted, #94a3b8)",
            fontSize: "13px",
          }}
        >
          No evidence items match this filter yet.
        </div>
      ) : (
        <ol
          style={{
            listStyle: "none",
            margin: 0,
            padding: 0,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
            gap: "12px",
          }}
        >
          {filteredEvidence.map((item, idx) => {
            const platform = PLATFORM_META[item.source] ?? {
              label: String(item.source || "Unknown"),
              color: "#94a3b8",
              bg: "rgba(148, 163, 184, 0.14)",
            };
            const freshness = getFreshnessBadge(item.freshness);
            const validatedLink = getSafeHttpUrl(item.url);
            const safeRunId = item.runId || "";

            return (
              <li
                key={`${item.id || safeRunId}-${idx}`}
                className="tf-evidence-card"
                style={{
                  background: "var(--tf-surface, #161c2c)",
                  border:
                    "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
                  borderRadius: "10px",
                  padding: "13px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "6px",
                      marginBottom: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          color: "var(--tf-accent, #818cf8)",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        [{idx + 1}]
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          color: platform.color,
                          background: platform.bg,
                        }}
                      >
                        {platform.label}
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          padding: "2px 6px",
                          borderRadius: "6px",
                          background: "rgba(148, 163, 184, 0.1)",
                          color: "var(--tf-muted, #94a3b8)",
                        }}
                      >
                        {item.region}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        color: freshness.color,
                        background: freshness.bg,
                      }}
                    >
                      {freshness.label}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      lineHeight: 1.4,
                      color: "var(--tf-text, #f1f5f9)",
                    }}
                  >
                    {item.title}
                  </div>

                  {item.snippet && (
                    <p
                      style={{
                        margin: "6px 0 0",
                        fontSize: "12px",
                        lineHeight: 1.45,
                        color: "var(--tf-muted, #94a3b8)",
                      }}
                    >
                      {item.snippet}
                    </p>
                  )}
                </div>

                <div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      gap: "6px",
                      fontSize: "11px",
                      color: "var(--tf-muted, #94a3b8)",
                      marginBottom: "8px",
                    }}
                  >
                    <span>Captured {formatCaptureTime(item.capturedAt)}</span>
                    <span title={safeRunId}>
                      runId:{" "}
                      <code style={{ color: "var(--tf-text, #f1f5f9)" }}>
                        {safeRunId.slice(0, 10)}
                        {safeRunId.length > 10 ? "…" : ""}
                      </code>
                    </span>
                  </div>

                  {validatedLink ? (
                    <a
                      href={validatedLink.safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open source ${idx + 1}: ${item.title} on ${validatedLink.host}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "var(--tf-cyan, #06b6d4)",
                        textDecoration: "none",
                      }}
                    >
                      <span>{validatedLink.host}</span>
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                    </a>
                  ) : (
                    <span
                      style={{
                        fontSize: "11px",
                        color: "var(--tf-amber, #f59e0b)",
                      }}
                    >
                      External link blocked (non-HTTP URL)
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default EvidencePanel;
