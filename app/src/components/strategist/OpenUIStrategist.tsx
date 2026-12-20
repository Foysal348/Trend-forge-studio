"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Renderer } from "@openuidev/react-lang";
import {
  buildGroundedOpenUILang,
  trendforgeLibrary,
} from "@/lib/openui-library";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import type {
  MarginOutput,
  NicheScanResult,
} from "@/types/trendforge";

export interface OpenUIStrategistProps {
  scan: NicheScanResult | null;
  marginOutput: MarginOutput | null;
  selectedSkuTitle?: string;
  onSaveSelected?: () => Promise<boolean>;
  onOpenMarginLab?: () => void;
  onOpenCreativeStudio?: () => void;
  onUsageUpdate?: (usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  }) => void;
}

const QUICK_PROMPTS = [
  "Is this niche a trap or a real $500 launch opportunity?",
  "Summarize the top buyer complaints and how our ad should counter them",
  "What margin risks could wipe out profit on our first MOQ order?",
];

export function OpenUIStrategist({
  scan,
  marginOutput,
  selectedSkuTitle,
  onSaveSelected,
  onOpenMarginLab,
  onOpenCreativeStudio,
  onUsageUpdate,
}: OpenUIStrategistProps) {
  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [grounding, setGrounding] = useState<{
    grounded: boolean;
    checkedNumbers: number;
    summary: string;
  } | null>(null);
  const [usage, setUsage] = useState<{
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  } | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [finishReason, setFinishReason] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState("");
  const requestRef = useRef<AbortController | null>(null);
  const [previewCode,setPreviewCode]=useState<string|null>(null);
  const [customCode, setCustomCode] = useState<string | null>(null);
  const lastValidCustomCodeRef = useRef<string | null>(null);
  const [renderErrors, setRenderErrors] = useState<string[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  const defaultGroundedCode = useMemo(() => {
    if (!scan) return null;
    return buildGroundedOpenUILang({
      niche: selectedSkuTitle || scan.niche,
      verdict: scan.heatScore.verdict,
      heatScore: scan.heatScore.total,
      confirmedCount: scan.arbitrageRows.filter(
        (r) => r.matchStatus === "MATCH_CONFIRMED"
      ).length,
      needsReviewCount: scan.needsReviewRows.length,
      marginPct: marginOutput?.base.contributionMarginPct ?? null,
      downsideProfit: marginOutput?.downside.contributionProfitPerUnitUsd ?? null,
      totalActualCostUsd: scan.totalActualCostUsd,
      topPainPoints: scan.painThemes.slice(0, 2).map((p) => p.theme),
      topSourceUrl: scan.evidence[0]?.url,
      canSave: Boolean(onSaveSelected),
      canOpenMargin: Boolean(onOpenMarginLab),
      canOpenCreative: Boolean(onOpenCreativeStudio),
    });
  }, [scan, marginOutput, selectedSkuTitle, onSaveSelected, onOpenMarginLab, onOpenCreativeStudio]);

  const activeCode = previewCode || customCode || defaultGroundedCode;

  const toolProvider = useMemo(
    () => ({
      calculate_margin: async (args: Record<string, unknown>) => {
        const res = await fetch("/api/margin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(args),
        });
        return res.json();
      },
      list_watchlist: async () => {const res=await fetch("/api/watchlist");if(!res.ok)throw new Error("Watchlist unavailable");const data=await res.json();return {countLabel:String(data.items?.length??0)};},
      save_selected: async () => {if(!onSaveSelected||!await onSaveSelected())throw new Error("Could not save selected SKU");return {saved:true};},
      open_margin_lab: async () => {onOpenMarginLab?.();return {opened:"margin"};},
      open_creative_studio: async () => {onOpenCreativeStudio?.();return {opened:"creative"};},
      fetch_wallet: async () => {
        const res = await fetch("/api/monid/wallet");
        return res.json();
      },
    }),
    [onSaveSelected, onOpenMarginLab, onOpenCreativeStudio]
  );

  const askStrategist = useCallback(
    async (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed) return;
      setLastPrompt(trimmed);
      setPreviewCode(null);
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setIsLoading(true);
      setApiError(null);
      setAiResponse(null);
      setTruncated(false);
      setFinishReason(null);

      const groundedContext = scan
        ? {
            niche: scan.niche,
            selectedSkuTitle: selectedSkuTitle || scan.arbitrageRows[0]?.canonicalTitle,
            heatScore: scan.heatScore,
            confirmedMatches: scan.arbitrageRows.slice(0, 5).map((r) => ({
              title: r.canonicalTitle,
              matchStatus: r.matchStatus,
              retailUnitPriceUsd: r.retailUnitPriceUsd,
              wholesaleUnitPriceUsd: r.wholesaleUnitPriceUsd,
              grossSpreadPct: r.grossSpreadPct,
              moq: r.moq,
            })),
            needsReviewCount: scan.needsReviewRows.length,
            painThemes: scan.painThemes.slice(0, 5).map((p) => p.theme),
            margin: marginOutput
              ? {
                  baseMarginPct: marginOutput.base.contributionMarginPct,
                  baseProfit: marginOutput.base.contributionProfitPerUnitUsd,
                  downsideProfit: marginOutput.downside.contributionProfitPerUnitUsd,
                  breakEvenPrice: marginOutput.base.breakEvenPriceUsd,
                  cashTiedUp: marginOutput.base.cashTiedUpUsd,
                }
              : null,
            totalActualCostUsd: scan.totalActualCostUsd,
          }
        : null;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            threadId: "local-session",
            mode: "strategist-stream",
            context: groundedContext,
            messages: [
              {
                id: `u-${Date.now()}`,
                role: "user",
                parts: [{ type: "text", text: trimmed }],
              },
            ],
          }),
        });

        type StrategistResult = {
          text?: string;
          sanitized?: string;
          grounding?: {
            grounded: boolean;
            checkedNumbers: number;
            summary: string;
          };
          usage?: {
            inputTokens?: number;
            outputTokens?: number;
            totalTokens?: number;
          };
          finishReason?: string;
          truncated?: boolean;
          error?: { message?: string };
        };

        let data: StrategistResult = {};
        if (res.ok && res.body && res.headers.get("content-type")?.includes("ndjson")) {
          const reader=res.body.getReader();const decoder=new TextDecoder();let pending="";let finalReceived=false;
          try {while(true){const {done,value}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});const lines=pending.split("\n");pending=lines.pop()??"";for(const line of lines){if(!line.trim())continue;const event=JSON.parse(line);if(event.type==="preview"&&typeof event.text==="string"&&!controller.signal.aborted)setPreviewCode(event.text);else if(event.type==="final"){data=event;finalReceived=true;}}}}finally{reader.releaseLock();}
          if(!finalReceived)throw new Error("Strategist stream ended before validation.");
          if(data.error)throw new Error(data.error.message||"Strategist stream failed.");
        } else data=await res.json();
        if (controller.signal.aborted) return;
        setPreviewCode(null);
        if (!res.ok) {
          throw new Error(
            data.error?.message || `Chat gateway returned HTTP ${res.status}`
          );
        }

        if (data.grounding) {
          setGrounding(data.grounding);
        }

        if (data.usage) {
          const inputTokens = Number.isFinite(data.usage.inputTokens)
            ? (data.usage.inputTokens as number)
            : 0;
          const outputTokens = Number.isFinite(data.usage.outputTokens)
            ? (data.usage.outputTokens as number)
            : 0;
          const totalTokens = Number.isFinite(data.usage.totalTokens)
            ? (data.usage.totalTokens as number)
            : inputTokens + outputTokens;
          const normalizedUsage = { inputTokens, outputTokens, totalTokens };
          setUsage(normalizedUsage);
          onUsageUpdate?.(normalizedUsage);
        }

        setFinishReason(data.finishReason ?? null);
        setTruncated(data.truncated === true);

        if (data.truncated || !data.grounding?.grounded) {
          setApiError(data.truncated ? "Incomplete response; previous valid decision preserved." : data.grounding?.summary ?? "Response grounding unavailable.");
          return;
        }
        const replyText = (data.sanitized || data.text || "").trim();
        if (
          replyText.includes("StrategistBoard(") ||
          replyText.includes("DecisionBanner(")
        ) {
          setRenderErrors([]);
          setCustomCode(replyText);
        } else {
          setAiResponse(replyText || "No response text returned.");
        }
        setQuestion("");
      } catch (err) {
        if (controller.signal.aborted) return;
        setApiError(
          err instanceof Error
            ? err.message
            : "Failed to reach OpenUI strategist gateway."
        );
      } finally {
        if (requestRef.current === controller) setPreviewCode(null);
        if (requestRef.current === controller && !controller.signal.aborted) setIsLoading(false);
      }
    },
    [scan, marginOutput, selectedSkuTitle, onUsageUpdate]
  );

  return (
    <section className="tf-card" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <span className="tf-badge" style={{ background: "rgba(6,182,212,0.15)", color: "var(--tf-cyan, #06b6d4)", border: "1px solid rgba(6,182,212,0.35)" }}>
              OpenUI Lang
            </span>
            <span className="tf-badge" style={{ background: "rgba(16,185,129,0.12)", color: "var(--tf-green, #10b981)" }}>
              Evidence checks
            </span>
            {usage && (
              <span
                className="tf-badge tf-num"
                style={{
                  background: "rgba(99,102,241,0.14)",
                  border: "1px solid rgba(99,102,241,0.35)",
                  color: "#c7d2fe",
                }}
              >
                {usage.inputTokens.toLocaleString()} in + {usage.outputTokens.toLocaleString()} out ({usage.totalTokens.toLocaleString()} tokens)
              </span>
            )}
          </div>
          <h2 style={{ fontSize: "1.12rem", fontWeight: 700, marginTop: "0.35rem" }}>
            Decision board
          </h2>
        </div>

        <button
          type="button"
          className="tf-btn-ghost"
          onClick={() => setShowSource((v) => !v)}
        >
          {showSource ? "Hide OpenUI Lang" : "Inspect OpenUI Lang"}
        </button>
      </div>

      {activeCode ? (
        <div
          style={{
            padding: "1rem",
            borderRadius: "12px",
            background: "rgba(255,255,255,0.02)",
            border: "1px solid var(--tf-border, rgba(255,255,255,0.08))",
          }}
        >
          <ErrorBoundary
            fallbackTitle="OpenUI Renderer Error — last valid state preserved"
            onRetry={() => {
              setCustomCode(lastValidCustomCodeRef.current);
              setRenderErrors([]);
            }}
          >
            <div inert={Boolean(previewCode)}><Renderer
              isStreaming={Boolean(previewCode)}
              response={activeCode}
              library={trendforgeLibrary}
              toolProvider={toolProvider}
              onError={(errs) => {
                if(previewCode)return;
                if (errs.length > 0) {
                  setRenderErrors(errs.map((e) => e.message));
                  // Revert broken custom OpenUI Lang back to last valid screen (#1955/#1978)
                  if (customCode && customCode !== lastValidCustomCodeRef.current) {
                    setCustomCode(lastValidCustomCodeRef.current);
                  }
                } else if (customCode) {
                  lastValidCustomCodeRef.current = customCode;
                }
              }}
            /></div>
          </ErrorBoundary>
        </div>
      ) : (
        <div style={{ padding: "1.25rem", textAlign: "center", color: "var(--tf-muted, #94a3b8)", fontSize: "0.9rem" }}>
          Scan a niche to see decision cards.
        </div>
      )}

      {showSource && activeCode ? (
        <pre
          style={{
            padding: "0.85rem",
            borderRadius: "10px",
            background: "#05070b",
            border: "1px solid rgba(255,255,255,0.08)",
            fontSize: "0.76rem",
            color: "#93c5fd",
            overflowX: "auto",
            lineHeight: 1.5,
          }}
        >
          {activeCode}
        </pre>
      ) : null}

      {renderErrors.length > 0 ? (
        <div style={{ fontSize: "0.8rem", color: "var(--tf-amber, #f59e0b)" }}>
          OpenUI parser notice (last valid screen preserved): {renderErrors[0]}
        </div>
      ) : null}

      <div style={{ borderTop: "1px solid var(--tf-border, rgba(255,255,255,0.08))", paddingTop: "0.9rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
          {QUICK_PROMPTS.map((q, index) => (
            <button
              key={q}
              title={q}
              type="button"
              className="tf-chip"
              disabled={isLoading}
              onClick={() => askStrategist(q)}
            >
              {["$500 launch", "Buyer complaints", "Margin risks"][index]}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askStrategist(question);
          }}
          style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}
        >
          <input
            type="text"
            className="tf-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about this scan…"
            aria-label="Ask OpenUI strategist"
            style={{ flex: "1 1 240px" }}
          />
          <button
            type="submit"
            className="tf-btn-primary"
            disabled={isLoading || !question.trim()}
          >
            {isLoading ? "Thinking…" : "Ask OpenUI"}
          </button>
        </form>

        {apiError ? (
          <div style={{ fontSize: "0.84rem", color: "var(--tf-red, #f43f5e)" }}>
            {apiError}
          </div>
        ) : null}

        {truncated ? (
          <div
            role="alert"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.6rem",
              padding: "0.65rem 0.9rem",
              borderRadius: "10px",
              background: "rgba(245, 158, 11, 0.14)",
              border: "1px solid rgba(245, 158, 11, 0.45)",
              color: "#fcd34d",
              fontSize: "0.82rem",
              fontWeight: 600,
            }}
          >
            <span>
              ⚠ Response truncated{finishReason ? ` (${finishReason})` : ""} — Retry
            </span>
            <button
              type="button"
              className="tf-btn-ghost"
              disabled={isLoading || !lastPrompt}
              onClick={() => void askStrategist(lastPrompt)}
              style={{
                padding: "4px 10px",
                fontSize: "0.78rem",
                borderColor: "rgba(245, 158, 11, 0.5)",
                color: "#fde68a",
              }}
            >
              Retry
            </button>
          </div>
        ) : null}

        {aiResponse ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            {grounding ? (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  alignSelf: "flex-start",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  background: grounding.grounded
                    ? "rgba(16,185,129,0.14)"
                    : "rgba(245,158,11,0.16)",
                  border: grounding.grounded
                    ? "1px solid rgba(16,185,129,0.4)"
                    : "1px solid rgba(245,158,11,0.4)",
                  color: grounding.grounded ? "#6ee7b7" : "#fcd34d",
                }}
              >
                {grounding.grounded ? "✓ Grounding Verified" : "⚠ Grounding Notice"} ·{" "}
                {grounding.summary}
              </div>
            ) : null}
            <div
              style={{
                padding: "0.9rem 1rem",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
                fontSize: "0.88rem",
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
              }}
            >
              {aiResponse}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default OpenUIStrategist;
