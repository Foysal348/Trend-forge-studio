"use client";

import { sanitizeHttpUrl } from "@/lib/safe-url.mjs";

import React from "react";
import type {
  FreshnessState,
  NormalizedListing,
  PainTheme,
  RedditDiscussion,
  SourcePlatform,
  SourceRunSummary,
} from "@/types/trendforge";

export interface SourceCardProps {
  platform: SourcePlatform;
  summary?: SourceRunSummary;
  listings?: NormalizedListing[];
  redditDiscussions?: RedditDiscussion[];
  painThemes?: PainTheme[];
  onInspectSource?: (platform: SourcePlatform) => void;
}

const PLATFORM_META: Record<
  SourcePlatform,
  { name: string; tag: string; accent: string; role: string }
> = {
  tiktok_shop: {
    name: "TikTok Shop",
    tag: "TT",
    accent: "#ff6b2c",
    role: "Viral Retail Demand",
  },
  amazon: {
    name: "Amazon",
    tag: "AZ",
    accent: "#f59e0b",
    role: "Search Retail Benchmark",
  },
  "1688": {
    name: "1688 Wholesale",
    tag: "1688",
    accent: "#06b6d4",
    role: "Factory Source & MOQ",
  },
  reddit: {
    name: "Reddit",
    tag: "RD",
    accent: "#8b5cf6",
    role: "Buyer Buzz & Complaints",
  },
};

const FRESHNESS_BADGE: Record<
  FreshnessState,
  { label: string; className: string }
> = {
  live: { label: "Live", className: "tf-badge tf-badge--live" },
  cached: { label: "Cached", className: "tf-badge tf-badge--cached" },
  stale: { label: "Stale", className: "tf-badge tf-badge--stale" },
  unavailable: {
    label: "Unavailable",
    className: "tf-badge tf-badge--unavailable",
  },
};

function sanitizeUrl(url?: string): string | null {
  return sanitizeHttpUrl(url) ?? null;
}

function formatCapturedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso || "Unknown";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatElapsed(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0.0s";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatUsdOrUnknown(price: number | null): React.ReactNode {
  if (price === null || !Number.isFinite(price)) {
    return <span className="tf-badge tf-badge--rose">Unknown</span>;
  }
  return (
    <span className="tf-num" style={{ fontWeight: 700, color: "var(--tf-text)" }}>
      ${price.toFixed(2)}
    </span>
  );
}

export function SourceCard({
  platform,
  summary: rawSummary,
  listings = [],
  redditDiscussions = [],
  painThemes = [],
  onInspectSource,
}: SourceCardProps) {
  const summary: SourceRunSummary = rawSummary ?? {
    status: "RUNNING",
    freshness: "unavailable",
    region: "US",
    capturedAt: "",
    count: 0,
    elapsedMs: 0,
  };
  const meta = PLATFORM_META[platform];
  const freshness =
    FRESHNESS_BADGE[summary.freshness] ?? FRESHNESS_BADGE.unavailable;

  const isErrorState =
    Boolean(summary.error) ||
    summary.status === "FAILED" ||
    summary.status === "TIMEOUT" ||
    summary.status === "PROVIDER_ERROR" ||
    summary.status === "BLOCKED";

  const previewListings = listings.slice(0, 3);
  const previewReddit = redditDiscussions.slice(0, 3);
  const previewPain = painThemes.slice(0, 4);

  const prices = listings.flatMap(({ unitPriceUsd: price }) =>
    typeof price === "number" && Number.isFinite(price) && price > 0 ? [price] : []
  ).sort((a, b) => a - b);
  const low = prices[0] ?? 0;
  const high = prices[prices.length - 1] ?? 0;
  const mid = Math.floor(prices.length / 2);
  const median = !prices.length ? 0 : prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;

  return (
    <article
      className={`tf-card tf-card--interactive tf-stack ${
        isErrorState ? "tf-card--rose" : ""
      }`}
      aria-label={`${meta.name} source summary`}
    >
      {/* Header */}
      <div className="tf-between">
        <div className="tf-row">
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: `${meta.accent}22`,
              border: `1px solid ${meta.accent}55`,
              color: meta.accent,
              fontWeight: 800,
              fontSize: 11,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
            aria-hidden="true"
          >
            {meta.tag}
          </span>
          <div>
            <h3 className="tf-card-title" style={{ fontSize: 15 }}>
              {meta.name}
            </h3>
            <p className="tf-card-subtitle" style={{ fontSize: 12 }}>
              {meta.role}
            </p>
          </div>
        </div>

        <span className={freshness.className}>
          {summary.freshness === "live" && <span className="tf-pulse-dot" />}
          {freshness.label}
        </span>
      </div>

      {/* Explicit Metadata Strip: Region, Capture Timestamp, Sample Count */}
      <div className="tf-source-meta">
        <div className="tf-meta-cell">
          <span className="tf-meta-label">Region</span>
          <span className="tf-meta-value tf-truncate">
            {summary.region || "Global"}
          </span>
        </div>
        <div className="tf-meta-cell">
          <span className="tf-meta-label">Captured</span>
          <span className="tf-meta-value tf-mono">
            {formatCapturedAt(summary.capturedAt)}
          </span>
        </div>
        <div className="tf-meta-cell">
          <span className="tf-meta-label">Samples</span>
          <span className="tf-meta-value tf-num">
            {summary.count} · {formatElapsed(summary.elapsedMs)}
          </span>
        </div>
      </div>

      {/* Error / Degraded Banner (Never Hidden) */}
      {isErrorState && (
        <div className="tf-alert tf-alert--rose" role="alert">
          <div className="tf-stack-sm" style={{ gap: 2 }}>
            <strong style={{ fontSize: 12 }}>
              Source status: {summary.status}
            </strong>
            <span style={{ fontSize: 12 }}>
              {summary.error ||
                "Provider did not return usable records for this run."}
            </span>
          </div>
        </div>
      )}

      {summary.sampleNote && (
        <p style={{ fontSize: 12, color: "var(--tf-text-muted)" }}>
          {summary.sampleNote}
        </p>
      )}

      {/* Marketplace Listings Preview */}
      {platform !== "reddit" && previewListings.length > 0 && (
        <div className="tf-stack-sm">
          {prices.length > 0 && (
            <div className="tf-price-range">
              <div className="tf-between">
                <span>Median / unit · {prices.length} priced</span>
                <strong className="tf-num">${median.toFixed(2)}</strong>
              </div>
              {high > low && <>
                <div className="tf-price-track" aria-hidden="true">
                  <i style={{ left: (100 * (median - low) / (high - low)) + "%" }} />
                </div>
                <div className="tf-between tf-num"><span>${low.toFixed(2)}</span><span>${high.toFixed(2)}</span></div>
              </>}
            </div>
          )}
          <details className="tf-fold">
            <summary>Sample listings ({previewListings.length})</summary>
            <div className="tf-stack-sm">
              {previewListings.map((item) => {
                const safeUrl = sanitizeUrl(item.url);
                return (
                  <div key={item.id} className="tf-listing-mini">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tf-clamp-2"
                          style={{
                            fontSize: 13,
                            fontWeight: 500,
                            color: "var(--tf-text)",
                            textDecoration: "none",
                          }}
                        >
                          {item.title}
                        </a>
                      ) : (
                        <div
                          className="tf-clamp-2"
                          style={{ fontSize: 13, fontWeight: 500 }}
                        >
                          {item.title}
                        </div>
                      )}

                      <div
                        className="tf-row"
                        style={{
                          marginTop: 5,
                          gap: 6,
                          fontSize: 11,
                          color: "var(--tf-text-dim)",
                        }}
                      >
                        {item.packCount > 1 && (
                          <span className="tf-badge tf-badge--violet">
                            {item.packCount}-pack
                          </span>
                        )}
                        {item.soldCountLabel && (
                          <span className="tf-num">{item.soldCountLabel}</span>
                        )}
                        {item.soldWindowNote && (
                          <span>· {item.soldWindowNote}</span>
                        )}
                        {typeof item.moq === "number" && item.moq > 0 && (
                          <span className="tf-mono">· MOQ {item.moq}</span>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        textAlign: "right",
                        flexShrink: 0,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        gap: 3,
                      }}
                    >
                      {formatUsdOrUnknown(item.priceUsd)}
                      {item.packCount > 1 && item.unitPriceUsd !== null && (
                        <span
                          className="tf-mono"
                          style={{ fontSize: 11, color: "var(--tf-text-muted)" }}
                        >
                          ${item.unitPriceUsd.toFixed(2)}/unit
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        </div>
      )}

      {/* Reddit Pain Themes + Discussions */}
      {platform === "reddit" && (
        <div className="tf-stack-sm">
          {previewPain.length > 0 && (
            <div className="tf-row" style={{ gap: 6 }}>
              {previewPain.map((pain) => (
                <span
                  key={pain.id}
                  className={`tf-badge ${
                    pain.severity === "high"
                      ? "tf-badge--rose"
                      : pain.severity === "medium"
                        ? "tf-badge--amber"
                        : "tf-badge--muted"
                  }`}
                >
                  {pain.theme} ({pain.frequency})
                </span>
              ))}
            </div>
          )}

          {previewReddit.length > 0 && <details className="tf-fold">
            <summary>Discussions ({previewReddit.length})</summary>
          {previewReddit.map((post) => {
            const safeUrl = sanitizeUrl(post.url);
            const sentimentBadge =
              post.sentiment === "negative"
                ? "tf-badge--rose"
                : post.sentiment === "positive"
                  ? "tf-badge--emerald"
                  : "tf-badge--amber";

            return (
              <div key={post.id} className="tf-listing-mini">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="tf-row" style={{ gap: 6, marginBottom: 4 }}>
                    <span className="tf-badge tf-badge--violet">
                      r/{post.subreddit.replace(/^r\//, "")}
                    </span>
                    <span className={`tf-badge ${sentimentBadge}`}>
                      {post.sentiment}
                    </span>
                    <span
                      className="tf-mono"
                      style={{ fontSize: 11, color: "var(--tf-text-dim)" }}
                    >
                      ↑{post.score} · {post.commentCount} comments
                    </span>
                  </div>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tf-clamp-2"
                      style={{ fontSize: 13, fontWeight: 500 }}
                    >
                      {post.title}
                    </a>
                  ) : (
                    <div
                      className="tf-clamp-2"
                      style={{ fontSize: 13, fontWeight: 500 }}
                    >
                      {post.title}
                    </div>
                  )}
                  {post.snippet && (
                    <p
                      className="tf-clamp-2"
                      style={{
                        fontSize: 12,
                        color: "var(--tf-text-muted)",
                        marginTop: 3,
                      }}
                    >
                      {post.snippet}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
          </details>}
        </div>
      )}

      {/* Empty Non-Error State */}
      {!isErrorState &&
        platform !== "reddit" &&
        previewListings.length === 0 && (
          <div
            style={{
              padding: "14px 12px",
              borderRadius: "var(--tf-radius-sm)",
              border: "1px dashed var(--tf-border-hover)",
              fontSize: 12.5,
              color: "var(--tf-text-muted)",
            }}
          >
            No listings returned for this source in the current scan.
          </div>
        )}

      {!isErrorState &&
        platform === "reddit" &&
        previewReddit.length === 0 &&
        previewPain.length === 0 && (
          <div
            style={{
              padding: "14px 12px",
              borderRadius: "var(--tf-radius-sm)",
              border: "1px dashed var(--tf-border-hover)",
              fontSize: 12.5,
              color: "var(--tf-text-muted)",
            }}
          >
            No Reddit threads matched this niche yet.
          </div>
        )}

      {onInspectSource && (
        <div className="tf-between" style={{ marginTop: "auto", paddingTop: 4 }}>
          <span style={{ fontSize: 11, color: "var(--tf-text-dim)" }}>
            Status: {summary.status}
          </span>
          <button
            type="button"
            className="tf-btn tf-btn--ghost tf-btn--xs"
            onClick={() => onInspectSource(platform)}
            aria-label={`Inspect ${meta.name} evidence`}
          >
            Inspect evidence →
          </button>
        </div>
      )}
    </article>
  );
}

export default SourceCard;
