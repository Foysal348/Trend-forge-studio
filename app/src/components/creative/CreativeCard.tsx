"use client";
import Image from "next/image";


import { sanitizeHttpUrl } from "@/lib/safe-url.mjs";

import React, { useEffect, useRef, useState } from "react";
import type {
  CreativeModality,
  CreativePack,
  PainTheme,
  PersistedMediaAsset,
} from "@/types/trendforge";

export interface CreativeCardProps {
  skuId: string;
  skuTitle: string;
  niche: string;
  marginPct: number | null;
  painThemes: PainTheme[];
  pack: CreativePack | null;
  loadingModality?: CreativeModality | null;
  walletBalanceUsd?: number | null;
  restoredFromCache?: boolean;
  onGenerate: (modalities: CreativeModality[], confirmedPaid: boolean) => void;
  onRecover?: (modality: "image" | "voice" | "video", runId: string) => void;
}

const ESTIMATED_COSTS: Record<
  Exclude<CreativeModality, "brief">,
  { label: string; provider: string; unitLabel: string; estimatedUsd: number }
> = {
  image: {
    label: "Hero Product Image",
    provider: "MiniMax",
    unitLabel: "~$0.0035",
    estimatedUsd: 0.0035,
  },
  voice: {
    label: "Voiceover Ad Hook",
    provider: "ElevenLabs",
    unitLabel: "~$0.04 / 1k chars",
    estimatedUsd: 0.04,
  },
  video: {
    label: "UGC Short Video",
    provider: "HeyGen",
    unitLabel: "~$0.02 / s (5s clip)",
    estimatedUsd: 0.10,
  },
};

function safeMediaUrl(url?: string): string | null {
  if (!url) return null;
  if (/^\/(?:generated|api\/media)\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(url)) return url;
  if (/^data:(?:image\/(?:png|jpeg|webp|gif|avif)|audio\/(?:mpeg|wav|ogg|mp4|webm|aac|flac)|video\/(?:mp4|webm|quicktime));base64,[A-Za-z0-9+/=]+$/.test(url)) return url;
  return sanitizeHttpUrl(url) ?? null;
}

function getAssetStatusMeta(
  asset: PersistedMediaAsset | undefined,
  isGenerating: boolean
): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  if (isGenerating || asset?.status === "generating") {
    return {
      label: "Generating…",
      color: "var(--tf-cyan, #06b6d4)",
      bg: "rgba(6, 182, 212, 0.14)",
      border: "rgba(6, 182, 212, 0.35)",
    };
  }
  if (!asset) {
    return {
      label: "Not Generated",
      color: "var(--tf-muted, #94a3b8)",
      bg: "rgba(148, 163, 184, 0.1)",
      border: "rgba(148, 163, 184, 0.25)",
    };
  }
  if (asset.status === "fallback" || asset.isFallback) {
    return {
      label: asset.fallbackLabel ? `Fallback · ${asset.fallbackLabel}` : "Fallback",
      color: "var(--tf-amber, #f59e0b)",
      bg: "rgba(245, 158, 11, 0.14)",
      border: "rgba(245, 158, 11, 0.35)",
    };
  }
  if (asset.status === "failed") {
    return {
      label: "Failed",
      color: "var(--tf-red, #f43f5e)",
      bg: "rgba(244, 63, 94, 0.14)",
      border: "rgba(244, 63, 94, 0.35)",
    };
  }
  return {
    label: "Ready",
    color: "var(--tf-green, #10b981)",
    bg: "rgba(16, 185, 129, 0.14)",
    border: "rgba(16, 185, 129, 0.35)",
  };
}

function estimateTotalUsd(modalities: CreativeModality[]): number {
  return modalities.reduce((sum, mod) => {
    if (mod === "brief") return sum;
    return sum + ESTIMATED_COSTS[mod].estimatedUsd;
  }, 0);
}

export function CreativeCard({
  skuId,
  skuTitle,
  niche,
  marginPct,
  painThemes,
  pack,
  loadingModality = null,
  walletBalanceUsd = null,
  restoredFromCache = false,
  onGenerate,
  onRecover,
}: CreativeCardProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pendingPaidModalities, setPendingPaidModalities] = useState<
    CreativeModality[] | null
  >(null);
  const cancelModalBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const passedGate = marginPct !== null && marginPct > 0;
  const negativeGate = marginPct !== null && marginPct <= 0;

  useEffect(() => {
    if (!pendingPaidModalities) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    cancelModalBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setPendingPaidModalities(null);
      } else if (event.key === "Tab" && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex="0"]')];
        const first = focusable[0], last = focusable.at(-1);
        if (first && last && (event.shiftKey ? document.activeElement === first : document.activeElement === last)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [pendingPaidModalities]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const requestGeneration = (modalities: CreativeModality[]) => {
    const requiresPaidApproval = modalities.some(
      (m) => m !== "brief"
    );
    if (requiresPaidApproval) {
      setPendingPaidModalities(modalities);
    } else {
      onGenerate(modalities, false);
    }
  };

  const confirmPaidGeneration = () => {
    if (!pendingPaidModalities) return;
    const toRun = pendingPaidModalities;
    setPendingPaidModalities(null);
    onGenerate(toRun, true);
  };

  const pendingEstimateUsd = pendingPaidModalities
    ? estimateTotalUsd(pendingPaidModalities)
    : 0;
  const insufficientWallet =
    walletBalanceUsd !== null &&
    walletBalanceUsd !== undefined &&
    pendingEstimateUsd > walletBalanceUsd;

  const renderMediaCard = (modality: "image" | "voice" | "video") => {
    const meta = ESTIMATED_COSTS[modality];
    const asset: PersistedMediaAsset | undefined =
      modality === "image"
        ? pack?.image
        : modality === "voice"
          ? pack?.voice
          : pack?.video;
    const isGenerating = loadingModality === modality;
    const statusMeta = getAssetStatusMeta(asset, isGenerating);
    const durableUrl =
      asset ? safeMediaUrl(asset.localUrl) : null;

    return (
      <div
        key={modality}
        className={`tf-media-card tf-media-${modality}`}
        style={{
          background: "var(--tf-surface, #161c2c)",
          border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
          borderRadius: "12px",
          padding: "14px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "8px",
              marginBottom: "10px",
            }}
          >
            <div>
              <h4
                style={{
                  margin: 0,
                  fontSize: "14px",
                  fontWeight: 700,
                  color: "var(--tf-text, #f1f5f9)",
                }}
              >
                {meta.label}
              </h4>
              <span
                style={{
                  fontSize: "11px",
                  color: "var(--tf-muted, #94a3b8)",
                }}
              >
                {meta.provider} · {meta.unitLabel}
              </span>
            </div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 600,
                padding: "2px 8px",
                borderRadius: "999px",
                color: statusMeta.color,
                background: statusMeta.bg,
                border: `1px solid ${statusMeta.border}`,
                whiteSpace: "nowrap",
              }}
            >
              {statusMeta.label}
            </span>
          </div>

          {/* Media Preview using durable localUrl (guards openui#1866 & #1768) */}
          <div
            style={{
              borderRadius: "10px",
              overflow: "hidden",
              background: "#0b0f17",
              border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.06))",
              minHeight: "170px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: modality === "voice" ? "12px" : "0",
            }}
          >
            {isGenerating ? (
              <div
                style={{
                  padding: "18px",
                  textAlign: "center",
                  fontSize: "12px",
                  color: "var(--tf-cyan, #06b6d4)",
                }}
              >
                Generating with {meta.provider} &amp; persisting locally…
              </div>
            ) : durableUrl ? (
              modality === "image" ? (
                <Image unoptimized width={640} height={190}
                  src={durableUrl}
                  alt={`Hero creative for ${skuTitle}`}
                  style={{
                    width: "100%",
                    height: "190px",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : modality === "voice" ? (
                <audio
                  controls
                  src={durableUrl}
                  style={{ width: "100%" }}
                  aria-label={`Voiceover ad hook for ${skuTitle}`}
                />
              ) : (
                <video
                  controls
                  playsInline
                  src={durableUrl}
                  style={{
                    width: "100%",
                    maxHeight: "210px",
                    display: "block",
                    background: "#000",
                  }}
                  aria-label={`UGC short video for ${skuTitle}`}
                />
              )
            ) : asset?.status === "failed" ? (
              <div
                style={{
                  padding: "16px",
                  textAlign: "center",
                  fontSize: "12px",
                  color: "var(--tf-red, #f43f5e)",
                }}
              >
                {asset.error || "Generation failed. You were billed $0 on error."}
              </div>
            ) : (
              <div
                style={{
                  padding: "16px",
                  textAlign: "center",
                  fontSize: "12px",
                  color: "var(--tf-muted, #94a3b8)",
                }}
              >
                Ready to generate durable {modality} asset
              </div>
            )}
          </div>

          {asset && (
            <div
              style={{
                marginTop: "8px",
                display: "flex",
                justifyContent: "space-between",
                fontSize: "11px",
                color: "var(--tf-muted, #94a3b8)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <span title={asset.runId}>
                Run: {asset.runId.slice(0, 10)}
                {asset.runId.length > 10 ? "…" : ""}
              </span>
              <span>
                Est ${asset.estimatedCostUsd.toFixed(4)} · Actual $
                {asset.actualCostUsd.toFixed(4)}
              </span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            type="button"
            disabled={loadingModality !== null}
            onClick={() => requestGeneration([modality])}
            aria-label={
              asset?.status === "failed"
                ? `Retry ${meta.label}`
                : `Generate ${meta.label}`
            }
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid rgba(99, 102, 241, 0.45)",
              background:
                loadingModality !== null
                  ? "rgba(99, 102, 241, 0.15)"
                  : "var(--tf-accent, #6366f1)",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 600,
              cursor: loadingModality !== null ? "not-allowed" : "pointer",
            }}
          >
            {isGenerating
              ? "Generating…"
              : asset?.status === "failed"
                ? "Retry"
                : asset
                  ? "Regenerate"
                  : `Generate ${modality === "image" ? "Image" : modality === "voice" ? "Voice" : "Video"}`}
          </button>

          {asset?.status === "failed" && onRecover && !asset.runId.startsWith("failed_") && (
            <button type="button" disabled={loadingModality !== null} className="tf-btn-ghost" onClick={() => onRecover(modality, asset.runId)}>Recover existing run</button>
          )}
          {durableUrl && (
            <a
              href={durableUrl}
              download={`${skuId}-${modality}`}
              aria-label={`Download ${meta.label}`}
              style={{
                padding: "8px 10px",
                borderRadius: "8px",
                border:
                  "1px solid var(--tf-border, rgba(255, 255, 255, 0.14))",
                background: "transparent",
                color: "var(--tf-text, #f1f5f9)",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Download
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      className="tf-card tf-creative-studio"
      aria-label="Economics-Gated Creative Studio"
      style={{
        background: "var(--tf-card, #111622)",
        border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        borderRadius: "14px",
        padding: "20px",
        color: "var(--tf-text, #f1f5f9)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12px",
          marginBottom: "14px",
        }}
      >
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
              Creative Studio
            </h2>
            {restoredFromCache && pack && (
              <span
                role="status"
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "3px 9px",
                  borderRadius: "999px",
                  background: "rgba(6, 182, 212, 0.14)",
                  border: "1px solid rgba(6, 182, 212, 0.38)",
                  color: "var(--tf-cyan, #06b6d4)",
                }}
              >
                Already Generated · Reload-Safe (#1542)
              </span>
            )}
          </div>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: "13px",
              color: "var(--tf-muted, #94a3b8)",
            }}
          >
            SKU: <strong style={{ color: "var(--tf-text, #f1f5f9)" }}>{skuTitle || "Untitled SKU"}</strong>
            {niche ? ` · Niche: ${niche}` : ""}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <button
            type="button"
            disabled={loadingModality !== null}
            onClick={() => requestGeneration(["brief", "image"])}
            aria-label="Generate Ad Brief and Hero Image"
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.14))",
              background: "var(--tf-surface, #161c2c)",
              color: "var(--tf-text, #f1f5f9)",
              fontSize: "12px",
              fontWeight: 600,
              cursor: loadingModality !== null ? "not-allowed" : "pointer",
            }}
          >
            Brief + Image (~$0.0035)
          </button>
          <button
            type="button"
            disabled={loadingModality !== null}
            onClick={() =>
              requestGeneration(["brief", "image", "voice", "video"])
            }
            aria-label="Generate Full Creative Pack with Image, Voice, and Video"
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid rgba(99, 102, 241, 0.5)",
              background: "var(--tf-accent, #6366f1)",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 700,
              cursor: loadingModality !== null ? "not-allowed" : "pointer",
            }}
          >
            Generate Full Pack (~${estimateTotalUsd(["image", "voice", "video"]).toFixed(3)})
          </button>
        </div>
      </div>

      {/* Economics Gate Banner */}
      <div
        role="status"
        className="tf-economics-gate"
        style={{
          padding: "12px 14px",
          borderRadius: "10px",
          marginBottom: "18px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          background: passedGate
            ? "rgba(16, 185, 129, 0.12)"
            : negativeGate
              ? "rgba(244, 63, 94, 0.12)"
              : "rgba(245, 158, 11, 0.12)",
          border: passedGate
            ? "1px solid rgba(16, 185, 129, 0.35)"
            : negativeGate
              ? "1px solid rgba(244, 63, 94, 0.35)"
              : "1px solid rgba(245, 158, 11, 0.35)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "999px",
              background: passedGate
                ? "var(--tf-green, #10b981)"
                : negativeGate
                  ? "var(--tf-red, #f43f5e)"
                  : "var(--tf-amber, #f59e0b)",
              flexShrink: 0,
            }}
          />
          <div>
            <strong
              style={{
                fontSize: "13px",
                color: passedGate
                  ? "var(--tf-green, #10b981)"
                  : negativeGate
                    ? "var(--tf-red, #f43f5e)"
                    : "var(--tf-amber, #f59e0b)",
              }}
            >
              {passedGate
                ? `Passed Economics Gate (${marginPct.toFixed(1)}% contribution margin)`
                : negativeGate
                  ? `Economics Gate Warning: Negative Margin (${marginPct.toFixed(1)}%)`
                  : "Economics Gate Unverified: Margin Unknown"}
            </strong>
            <div
              style={{
                fontSize: "12px",
                color: "var(--tf-text, #f1f5f9)",
                opacity: 0.88,
                marginTop: "2px",
              }}
            >
              {passedGate
                ? "Unit economics are positive after landed cost, fees, and CPA. Safe to invest in ad creatives."
                : negativeGate
                  ? "Unit economics are currently unprofitable. You may still override and generate creatives for testing."
                  : "Run the Margin Simulator first to verify true landed profit, or override to generate now."}
            </div>
          </div>
        </div>
        {walletBalanceUsd !== null && walletBalanceUsd !== undefined && (
          <span
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--tf-muted, #94a3b8)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            Wallet: ${walletBalanceUsd.toFixed(2)}
          </span>
        )}
      </div>

      {/* Grounded Pain Themes */}
      {painThemes.length > 0 && (
        <div style={{ marginBottom: "18px" }}>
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
            Grounded Buyer Complaints ({painThemes.length})
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {painThemes.slice(0, 6).map((pt) => (
              <span
                key={pt.id}
                style={{
                  fontSize: "12px",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  background: "rgba(99, 102, 241, 0.12)",
                  border: "1px solid rgba(99, 102, 241, 0.25)",
                  color: "var(--tf-text, #f1f5f9)",
                }}
              >
                {pt.theme} ({pt.frequency})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Evidence-Bound Ad Brief */}
      <div
        className="tf-ad-brief"
        style={{
          background: "var(--tf-surface, #161c2c)",
          border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
          borderRadius: "12px",
          padding: "16px",
          marginBottom: "18px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "10px",
            marginBottom: "12px",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700 }}>
            Evidence-Bound Ad Brief
          </h3>
          <button
            type="button"
            disabled={loadingModality !== null}
            onClick={() => requestGeneration(["brief"])}
            aria-label="Generate or refresh Ad Brief"
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.12))",
              background: "transparent",
              color: "var(--tf-text, #f1f5f9)",
              fontSize: "12px",
              fontWeight: 600,
              cursor: loadingModality !== null ? "not-allowed" : "pointer",
            }}
          >
            {loadingModality === "brief"
              ? "Drafting Brief…"
              : pack?.brief
                ? "Regenerate Brief"
                : "Generate Brief"}
          </button>
        </div>

        {pack?.brief ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {/* Brand / Trademark Risk Banner (monid#88) */}
            {pack.brief.trademarkRiskTerms &&
              pack.brief.trademarkRiskTerms.length > 0 && (
                <div
                  role="alert"
                  style={{
                    padding: "11px 14px",
                    borderRadius: "10px",
                    background: "rgba(245, 158, 11, 0.12)",
                    border: "1px solid rgba(245, 158, 11, 0.42)",
                    color: "#fde68a",
                    fontSize: "12.5px",
                    lineHeight: 1.5,
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      color: "var(--tf-amber, #f59e0b)",
                      marginBottom: "4px",
                    }}
                  >
                    ⚠ Brand / Trademark Risk (#88)
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: pack.brief.trademarkNotice ? "6px" : 0 }}>
                    {pack.brief.trademarkRiskTerms.map((term, idx) => (
                      <span
                        key={`tm-${idx}-${term}`}
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: "999px",
                          background: "rgba(245, 158, 11, 0.2)",
                          border: "1px solid rgba(245, 158, 11, 0.45)",
                          color: "#fcd34d",
                        }}
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                  {pack.brief.trademarkNotice && (
                    <div style={{ color: "var(--tf-text, #f1f5f9)", opacity: 0.9 }}>
                      {pack.brief.trademarkNotice}
                    </div>
                  )}
                </div>
              )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "12px",
              }}
            >
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "rgba(11, 15, 23, 0.55)",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    color: "var(--tf-muted, #94a3b8)",
                    textTransform: "uppercase",
                  }}
                >
                  Headline
                </div>
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    marginTop: "4px",
                  }}
                >
                  {pack.brief.headline}
                </div>
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "rgba(11, 15, 23, 0.55)",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    color: "var(--tf-muted, #94a3b8)",
                    textTransform: "uppercase",
                  }}
                >
                  Positioning Angle
                </div>
                <div
                  style={{
                    fontSize: "13px",
                    marginTop: "4px",
                    color: "var(--tf-text, #f1f5f9)",
                  }}
                >
                  {pack.brief.positioningAngle}
                </div>
              </div>
            </div>

            {/* Copyable Hooks */}
            <div>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "var(--tf-muted, #94a3b8)",
                  marginBottom: "8px",
                }}
              >
                Copyable Hooks
              </div>
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                {(pack.brief.hooks ?? []).map((hook, idx) => {
                  const key = `hook-${idx}`;
                  return (
                    <div
                      key={key}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        background: "rgba(11, 15, 23, 0.55)",
                        border:
                          "1px solid var(--tf-border, rgba(255, 255, 255, 0.06))",
                      }}
                    >
                      <span style={{ fontSize: "13px", lineHeight: 1.4 }}>
                        “{hook}”
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(key, hook)}
                        aria-label={`Copy hook ${idx + 1}`}
                        style={{
                          padding: "4px 9px",
                          borderRadius: "6px",
                          border:
                            "1px solid var(--tf-border, rgba(255, 255, 255, 0.14))",
                          background:
                            copiedKey === key
                              ? "rgba(16, 185, 129, 0.16)"
                              : "transparent",
                          color:
                            copiedKey === key
                              ? "var(--tf-green, #10b981)"
                              : "var(--tf-muted, #94a3b8)",
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      >
                        {copiedKey === key ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 30-Second Script */}
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "6px",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    color: "var(--tf-muted, #94a3b8)",
                  }}
                >
                  30-Second Script
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy("script30s", pack.brief.script30s)}
                  aria-label="Copy 30-second script"
                  style={{
                    padding: "4px 9px",
                    borderRadius: "6px",
                    border:
                      "1px solid var(--tf-border, rgba(255, 255, 255, 0.14))",
                    background:
                      copiedKey === "script30s"
                        ? "rgba(16, 185, 129, 0.16)"
                        : "transparent",
                    color:
                      copiedKey === "script30s"
                        ? "var(--tf-green, #10b981)"
                        : "var(--tf-muted, #94a3b8)",
                    fontSize: "11px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {copiedKey === "script30s" ? "Copied!" : "Copy Script"}
                </button>
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: "12px",
                  borderRadius: "8px",
                  background: "rgba(11, 15, 23, 0.65)",
                  border:
                    "1px solid var(--tf-border, rgba(255, 255, 255, 0.06))",
                  fontFamily: "inherit",
                  fontSize: "13px",
                  lineHeight: 1.55,
                  whiteSpace: "pre-wrap",
                  color: "var(--tf-text, #f1f5f9)",
                }}
              >
                {pack.brief.script30s}
              </pre>
            </div>

            {/* Allowed Claims vs Claims to Avoid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "12px",
              }}
            >
              <div
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  background: "rgba(16, 185, 129, 0.08)",
                  border: "1px solid rgba(16, 185, 129, 0.25)",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "var(--tf-green, #10b981)",
                    marginBottom: "8px",
                  }}
                >
                  Allowed Claims (Evidence-Backed)
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: "18px",
                    fontSize: "12px",
                    lineHeight: 1.55,
                    color: "var(--tf-text, #f1f5f9)",
                  }}
                >
                  {(pack.brief.allowedClaims ?? []).map((claim, idx) => (
                    <li key={`allow-${idx}`}>{claim}</li>
                  ))}
                </ul>
              </div>

              <div
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  background: "rgba(244, 63, 94, 0.08)",
                  border: "1px solid rgba(244, 63, 94, 0.25)",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "var(--tf-red, #f43f5e)",
                    marginBottom: "8px",
                  }}
                >
                  Claims to Avoid (Policy / Unverified)
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: "18px",
                    fontSize: "12px",
                    lineHeight: 1.55,
                    color: "var(--tf-text, #f1f5f9)",
                  }}
                >
                  {(pack.brief.claimsToAvoid ?? []).map((claim, idx) => (
                    <li key={`avoid-${idx}`}>{claim}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              color: "var(--tf-muted, #94a3b8)",
            }}
          >
            Generate an evidence-bound ad brief grounded in live Reddit buyer
            complaints and verified product specs.
          </p>
        )}
      </div>

      {/* 3 Media Cards: Hero Image, Voiceover, UGC Video */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "14px",
        }}
      >
        {renderMediaCard("image")}
        {renderMediaCard("voice")}
        {renderMediaCard("video")}
      </div>

      {/* Pre-run Cost Approval Modal */}
      {pendingPaidModalities && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-label="Confirm paid media generation"
          aria-modal="true"
          aria-labelledby="tf-cost-approval-title"
          onClick={() => setPendingPaidModalities(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(4, 7, 13, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "440px",
              background: "var(--tf-card, #111622)",
              border: "1px solid rgba(99, 102, 241, 0.4)",
              borderRadius: "14px",
              padding: "20px",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.55)",
              color: "var(--tf-text, #f1f5f9)",
            }}
          >
            <h3
              id="tf-cost-approval-title"
              style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 700 }}
            >
              Approve Paid Media Generation
            </h3>
            <p
              style={{
                margin: "0 0 14px",
                fontSize: "13px",
                color: "var(--tf-muted, #94a3b8)",
                lineHeight: 1.5,
              }}
            >
              Review the estimated Monid charges before running paid media
              providers. Assets are persisted locally immediately after
              generation.
            </p>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                padding: "12px",
                borderRadius: "10px",
                background: "var(--tf-surface, #161c2c)",
                border:
                  "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
                marginBottom: "14px",
              }}
            >
              {pendingPaidModalities
                .filter(
                  (m): m is Exclude<CreativeModality, "brief"> => m !== "brief"
                )
                .map((m) => (
                  <div
                    key={m}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "13px",
                    }}
                  >
                    <span>
                      {ESTIMATED_COSTS[m].label} ({ESTIMATED_COSTS[m].provider})
                    </span>
                    <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                      ~${ESTIMATED_COSTS[m].estimatedUsd.toFixed(4)}
                    </strong>
                  </div>
                ))}
              <div
                style={{
                  borderTop:
                    "1px solid var(--tf-border, rgba(255, 255, 255, 0.1))",
                  paddingTop: "8px",
                  marginTop: "4px",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "14px",
                  fontWeight: 700,
                }}
              >
                <span>Estimated Total</span>
                <span
                  style={{
                    color: "var(--tf-cyan, #06b6d4)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  ~${pendingEstimateUsd.toFixed(4)}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "12px",
                  color: insufficientWallet
                    ? "var(--tf-red, #f43f5e)"
                    : "var(--tf-muted, #94a3b8)",
                }}
              >
                <span>Current Monid Wallet Balance</span>
                <span style={{ fontVariantNumeric: "tabular-nums" }}>
                  {walletBalanceUsd !== null && walletBalanceUsd !== undefined
                    ? `$${walletBalanceUsd.toFixed(2)}`
                    : "Unknown"}
                </span>
              </div>
            </div>

            {insufficientWallet && (
              <div
                role="alert"
                style={{
                  marginBottom: "12px",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  background: "rgba(244, 63, 94, 0.12)",
                  border: "1px solid rgba(244, 63, 94, 0.35)",
                  color: "var(--tf-red, #f43f5e)",
                  fontSize: "12px",
                }}
              >
                Estimated cost exceeds your current wallet balance. Top up Monid
                or generate Brief + Image only.
              </div>
            )}

            {!passedGate && (
              <div
                style={{
                  marginBottom: "12px",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  background: "rgba(245, 158, 11, 0.12)",
                  border: "1px solid rgba(245, 158, 11, 0.35)",
                  color: "var(--tf-amber, #f59e0b)",
                  fontSize: "12px",
                }}
              >
                Economics Gate override: margin is currently{" "}
                {marginPct === null ? "unverified" : `${marginPct.toFixed(1)}%`}.
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "8px",
              }}
            >
              <button
                ref={cancelModalBtnRef}
                type="button"
                onClick={() => setPendingPaidModalities(null)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border:
                    "1px solid var(--tf-border, rgba(255, 255, 255, 0.14))",
                  background: "transparent",
                  color: "var(--tf-text, #f1f5f9)",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmPaidGeneration}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "1px solid rgba(99, 102, 241, 0.5)",
                  background: "var(--tf-accent, #6366f1)",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Approve &amp; Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default CreativeCard;
