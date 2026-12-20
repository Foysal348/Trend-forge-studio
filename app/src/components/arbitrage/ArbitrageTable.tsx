"use client";

import { sanitizeHttpUrl } from "@/lib/safe-url.mjs";

import React, { useState } from "react";
import type { ArbitrageRow, MatchStatus, NormalizedListing } from "@/types/trendforge";

export interface ArbitrageTableProps {
  arbitrageRows: ArbitrageRow[];
  needsReviewRows: ArbitrageRow[];
  selectedSkuId?: string;
  onSelectSku: (row: ArbitrageRow) => void;
  onAddWatchlist: (row: ArbitrageRow) => void;
  onInspectEvidence?: (row: ArbitrageRow) => void;
}

type TableTab = "comparable" | "needs_review";

const MATCH_META: Record<
  MatchStatus,
  { label: string; badgeClass: string; short: string }
> = {
  MATCH_CONFIRMED: {
    label: "Match Confirmed",
    badgeClass: "tf-badge tf-badge--emerald",
    short: "Confirmed",
  },
  MATCH_POSSIBLE: {
    label: "Match Possible",
    badgeClass: "tf-badge tf-badge--amber",
    short: "Possible",
  },
  NOT_COMPARABLE: {
    label: "Not Comparable",
    badgeClass: "tf-badge tf-badge--rose",
    short: "Mismatch",
  },
};

function sanitizeUrl(url?: string): string | null {
  return sanitizeHttpUrl(url) ?? null;
}

function toFiniteNumberOrNull(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const parsed = Number(v);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function renderUnitPriceCell(
  unitPriceUsd: number | null,
  listing: NormalizedListing | null
) {
  const safeUnitPrice = toFiniteNumberOrNull(unitPriceUsd);
  if (safeUnitPrice === null) {
    return (
      <div className="tf-stack-sm" style={{ gap: 4 }}>
        <span className="tf-badge tf-badge--rose" style={{ width: "fit-content" }}>
          Unknown
        </span>
        <span style={{ fontSize: 11, color: "var(--tf-text-dim)" }}>
          Price missing
        </span>
      </div>
    );
  }

  const packCount = Math.max(1, Math.round(toFiniteNumberOrNull(listing?.packCount) ?? 1));
  const totalPrice = toFiniteNumberOrNull(listing?.priceUsd);

  return (
    <div className="tf-stack-sm" style={{ gap: 3 }}>
      <span
        className="tf-num"
        style={{ fontSize: 15, fontWeight: 700, color: "var(--tf-text)" }}
      >
        ${safeUnitPrice.toFixed(2)}
        <span
          style={{
            fontSize: 11,
            fontWeight: 500,
            color: "var(--tf-text-dim)",
          }}
        >
          /unit
        </span>
      </span>
      {packCount > 1 && (
        <span
          className="tf-mono"
          style={{ fontSize: 11, color: "#a78bfa" }}
          title="Unit-price normalized by pack count"
        >
          {packCount}-pack → ${safeUnitPrice.toFixed(2)}/unit
          {totalPrice !== null ? ` ($${totalPrice.toFixed(2)} total)` : ""}
        </span>
      )}
    </div>
  );
}

export function ArbitrageTable({
  arbitrageRows,
  needsReviewRows,
  selectedSkuId,
  onSelectSku,
  onAddWatchlist,
  onInspectEvidence,
}: ArbitrageTableProps) {
  const [activeTab, setActiveTab] = useState<TableTab>("comparable");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [showAll, setShowAll] = useState(false);
  const visibleRows =
    activeTab === "comparable" ? arbitrageRows : needsReviewRows;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddWatchlist = (row: ArbitrageRow) => {
    setAddedIds((prev) => ({ ...prev, [row.id]: true }));
    onAddWatchlist(row);
  };

  return (
    <section className="tf-card tf-stack" aria-label="Arbitrage Matrix">
      {/* Header & Tabs */}
      <div className="tf-between">
        <div>
          <h2 className="tf-card-title">
            Unit price comparison
          </h2>
          <p className="tf-card-subtitle">
            Needs Review includes pack mismatches and missing prices.
          </p>
        </div>

        <div className="tf-tabs" role="tablist" aria-label="Arbitrage match groups">
          <button
            type="button"
            role="tab"
            id="tf-tab-comparable"
            aria-selected={activeTab === "comparable"}
            aria-controls="tf-panel-arbitrage"
            className={`tf-tab ${
              activeTab === "comparable" ? "tf-tab--active" : ""
            }`}
            onClick={() => setActiveTab("comparable")}
          >
            <span>Comparable Matches</span>
            <span className="tf-badge tf-badge--emerald tf-num">
              {arbitrageRows.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="tf-tab-review"
            aria-selected={activeTab === "needs_review"}
            aria-controls="tf-panel-arbitrage"
            className={`tf-tab ${
              activeTab === "needs_review" ? "tf-tab--active" : ""
            }`}
            onClick={() => setActiveTab("needs_review")}
          >
            <span>Needs Review</span>
            <span
              className={`tf-badge tf-num ${
                needsReviewRows.length > 0
                  ? "tf-badge--rose"
                  : "tf-badge--muted"
              }`}
            >
              {needsReviewRows.length}
            </span>
          </button>
        </div>
      </div>

      {/* Table Panel */}
      <div
        id="tf-panel-arbitrage"
        role="tabpanel"
        aria-labelledby={
          activeTab === "comparable" ? "tf-tab-comparable" : "tf-tab-review"
        }
      >
        {visibleRows.length === 0 ? (
          <div
            style={{
              padding: "28px 18px",
              textAlign: "center",
              borderRadius: "var(--tf-radius-md)",
              border: "1px dashed var(--tf-border-hover)",
              color: "var(--tf-text-muted)",
            }}
          >
            {activeTab === "comparable"
              ? "No verified comparable matches yet. Check the Needs Review tab for unmatched or missing-price items."
              : "No items flagged for review — all matched SKUs passed pack-size and price checks."}
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th scope="col">Product & Identity Match</th>
                  <th scope="col">Retail Unit Price</th>
                  <th scope="col">1688 Source / MOQ</th>
                  <th scope="col">Gross Spread</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {(showAll ? visibleRows : visibleRows.slice(0, 5)).map((row) => {
                  const matchMeta =
                    MATCH_META[row.matchStatus] ?? MATCH_META.NOT_COMPARABLE;
                  const isExpanded = Boolean(expandedIds[row.id]);
                  const isSelected = selectedSkuId === row.id;
                  const isAdded = Boolean(addedIds[row.id]);
                  const retailUrl = sanitizeUrl(row.retailListing.url);
                  const wholesaleUrl = sanitizeUrl(row.wholesaleListing?.url);

                  const safeConfidence = toFiniteNumberOrNull(row.matchConfidence) ?? 0;
                  const safeMoq = toFiniteNumberOrNull(row.moq);
                  const safeGrossSpreadUsd = toFiniteNumberOrNull(row.grossSpreadUsd);
                  const safeGrossSpreadPct = toFiniteNumberOrNull(row.grossSpreadPct);
                  const spreadPositive =
                    safeGrossSpreadUsd !== null && safeGrossSpreadUsd > 0;

                  return (
                    <React.Fragment key={row.id}>
                      <tr
                        className={`tf-table-row ${
                          isSelected ? "tf-row-selected" : ""
                        }`}
                      >
                        {/* Product & Match */}
                        <td style={{ maxWidth: 340 }}>
                          <div className="tf-stack-sm" style={{ gap: 6 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: 13.5,
                                color: "var(--tf-text)",
                              }}
                              className="tf-clamp-2"
                            >
                              {row.canonicalTitle}
                            </div>

                            <div className="tf-row" style={{ gap: 6 }}>
                              <span className={matchMeta.badgeClass}>
                                {matchMeta.label} ·{" "}
                                <span className="tf-num">
                                  {Math.round(safeConfidence)}%
                                </span>
                              </span>
                              <span className="tf-badge tf-badge--muted">
                                {row.retailPlatform === "tiktok_shop"
                                  ? "TikTok Shop"
                                  : "Amazon"}
                              </span>
                            </div>

                            <div className="tf-row" style={{ gap: 8 }}>
                              <button
                                type="button"
                                className="tf-btn tf-btn--ghost tf-btn--xs"
                                onClick={() => toggleExpand(row.id)}
                                aria-expanded={isExpanded}
                                aria-controls={`tf-why-${row.id}`}
                                style={{ paddingLeft: 0 }}
                              >
                                {isExpanded ? "▾ Hide match details" : "▸ Why this match?"}
                              </button>
                              {onInspectEvidence && (
                                <button
                                  type="button"
                                  className="tf-btn tf-btn--ghost tf-btn--xs"
                                  onClick={() => onInspectEvidence(row)}
                                >
                                  Evidence
                                </button>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Retail Unit Price */}
                        <td>
                          {renderUnitPriceCell(
                            row.retailUnitPriceUsd,
                            row.retailListing
                          )}
                          {row.retailListing.soldCountLabel && (
                            <div
                              style={{
                                fontSize: 11,
                                color: "var(--tf-text-dim)",
                                marginTop: 4,
                              }}
                            >
                              {row.retailListing.soldCountLabel}
                              {row.retailListing.soldWindowNote
                                ? ` (${row.retailListing.soldWindowNote})`
                                : ""}
                            </div>
                          )}
                        </td>

                        {/* Wholesale Unit Price & MOQ */}
                        <td>
                          {renderUnitPriceCell(
                            row.wholesaleUnitPriceUsd,
                            row.wholesaleListing
                          )}
                          <div
                            className="tf-mono"
                            style={{
                              fontSize: 11,
                              color: "var(--tf-text-dim)",
                              marginTop: 4,
                            }}
                          >
                            {safeMoq !== null && safeMoq > 0
                              ? `MOQ: ${Math.round(safeMoq)} units`
                              : "MOQ: Unknown"}
                          </div>
                        </td>

                        {/* Gross Spread */}
                        <td>
                          {safeGrossSpreadUsd === null ? (
                            <span className="tf-badge tf-badge--rose">
                              Unknown
                            </span>
                          ) : (
                            <div className="tf-stack-sm" style={{ gap: 3 }}>
                              <span
                                className={`tf-num ${
                                  spreadPositive
                                    ? "tf-text-emerald"
                                    : "tf-text-rose"
                                }`}
                                style={{ fontSize: 15, fontWeight: 700 }}
                              >
                                {safeGrossSpreadUsd >= 0 ? "+" : "-"}$
                                {Math.abs(safeGrossSpreadUsd).toFixed(2)}
                              </span>
                              {safeGrossSpreadPct !== null && (
                                <span
                                  className="tf-mono"
                                  style={{
                                    fontSize: 11.5,
                                    color: spreadPositive
                                      ? "#34d399"
                                      : "#fb7185",
                                  }}
                                >
                                  {safeGrossSpreadPct.toFixed(1)}% gross
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <div
                            className="tf-row"
                            style={{ justifyContent: "flex-end", gap: 6 }}
                          >
                            <button
                              type="button"
                              className={`tf-btn tf-btn--sm ${
                                isSelected
                                  ? "tf-btn--emerald"
                                  : "tf-btn--primary"
                              }`}
                              onClick={() => onSelectSku(row)}
                              aria-label={`Simulate margin for ${row.canonicalTitle}`}
                            >
                              {isSelected ? "Simulating ✓" : "Simulate Margin →"}
                            </button>
                            <button
                              type="button"
                              className="tf-btn tf-btn--secondary tf-btn--sm"
                              onClick={() => handleAddWatchlist(row)}
                              aria-label={`Add ${row.canonicalTitle} to watchlist`}
                            >
                              {isAdded ? "Saved ✓" : "+ Watchlist"}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable "Why this match?" Inline Panel */}
                      {isExpanded && (
                        <tr id={`tf-why-${row.id}`}>
                          <td colSpan={5} className="tf-expand-cell">
                            <div className="tf-expand-panel">
                              <div className="tf-stack-sm" style={{ gap: 8 }}>
                                <div
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.06em",
                                    color: "var(--tf-text-dim)",
                                  }}
                                >
                                  Identity & Pack-Size Verification
                                </div>
                                <p
                                  style={{
                                    fontSize: 13,
                                    color: "var(--tf-text-secondary)",
                                  }}
                                >
                                  {row.matchExplanation}
                                </p>

                                <div className="tf-row" style={{ gap: 6 }}>
                                  {(row.matchedFields ?? []).map((field, fIdx) => (
                                    <span
                                      key={`m-${fIdx}-${field}`}
                                      className="tf-badge tf-badge--emerald"
                                    >
                                      ✓ {field}
                                    </span>
                                  ))}
                                  {(row.mismatchedFields ?? []).map((field, fIdx) => (
                                    <span
                                      key={`x-${fIdx}-${field}`}
                                      className="tf-badge tf-badge--rose"
                                    >
                                      ✕ {field}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div
                                className="tf-stack-sm"
                                style={{
                                  gap: 8,
                                  padding: "10px 12px",
                                  borderRadius: "var(--tf-radius-sm)",
                                  background: "rgba(255,255,255,0.03)",
                                  border: "1px solid var(--tf-border)",
                                  fontSize: 12,
                                }}
                              >
                                <div className="tf-between">
                                  <span className="tf-muted">Retail Listing</span>
                                  {retailUrl ? (
                                    <a
                                      href={retailUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="tf-text-cyan"
                                    >
                                      Open source ↗
                                    </a>
                                  ) : (
                                    <span className="tf-dim">No URL</span>
                                  )}
                                </div>
                                <div className="tf-truncate">
                                  {row.retailListing.title}
                                </div>

                                <div
                                  className="tf-between"
                                  style={{
                                    marginTop: 4,
                                    paddingTop: 8,
                                    borderTop: "1px solid var(--tf-border)",
                                  }}
                                >
                                  <span className="tf-muted">
                                    1688 Wholesale Listing
                                  </span>
                                  {wholesaleUrl ? (
                                    <a
                                      href={wholesaleUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="tf-text-cyan"
                                    >
                                      Open 1688 ↗
                                    </a>
                                  ) : (
                                    <span className="tf-dim">
                                      {row.wholesaleListing
                                        ? "No URL"
                                        : "Not matched"}
                                    </span>
                                  )}
                                </div>
                                <div className="tf-truncate">
                                  {row.wholesaleListing?.title ??
                                    "No comparable 1688 supplier listing"}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {visibleRows.length > 5 && (
        <button type="button" className="tf-btn-ghost" aria-expanded={showAll}
          onClick={() => setShowAll(value => !value)}>
          {showAll ? "Show first 5" : "Show all " + visibleRows.length + " products"}
        </button>
      )}
    </section>
  );
}

export default ArbitrageTable;
