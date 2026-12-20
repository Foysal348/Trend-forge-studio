"use client";

import { sanitizeHttpUrl } from "@/lib/safe-url.mjs";

import React from "react";
import { action, createLibrary, defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { z } from "zod/v4";

function safeUrl(url?: string): string | null {
  return sanitizeHttpUrl(url) ?? null;
}

const DecisionBanner = defineComponent({
  name: "DecisionBanner",
  description:
    "Top executive verdict banner for a product niche or SKU decision.",
  props: z.object({
    verdict: z.string(),
    headline: z.string(),
    summary: z.string(),
    confidence: z.string().optional(),
  }),
  component: ({ props }) => {
    const upper = (props.verdict || "").toUpperCase();
    const tone =
      /^(STRONG[ _]BUY|BUY|GO)$/.test(upper.trim())
        ? "var(--tf-green, #10b981)"
        : /AVOID|TRAP|NO[ _-]?GO|DO NOT BUY/.test(upper)
          ? "var(--tf-red, #f43f5e)"
          : upper === "WATCH" ? "var(--tf-cyan, #06b6d4)" : "var(--tf-amber, #f59e0b)";

    return (
      <div
        className="tf-card tf-decision-banner"
        style={{
          borderLeft: `4px solid ${tone}`,
          padding: "1rem 1.25rem",
          marginBottom: "0.9rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            marginBottom: "0.4rem",
            flexWrap: "wrap",
          }}
        >
          <span
            className="tf-badge"
            style={{
              background: "rgba(255,255,255,0.06)",
              color: tone,
              border: `1px solid ${tone}`,
              fontWeight: 700,
              fontSize: "0.75rem",
              letterSpacing: "0.04em",
            }}
          >
            {props.verdict}
          </span>
          {props.confidence ? (
            <span style={{ fontSize: "0.78rem", color: "var(--tf-muted, #94a3b8)" }}>
              Confidence: {props.confidence}
            </span>
          ) : null}
        </div>
        <h3 style={{ fontSize: "1.08rem", fontWeight: 700, marginBottom: "0.35rem" }}>
          {props.headline}
        </h3>
        <p style={{ fontSize: "0.9rem", color: "var(--tf-muted, #94a3b8)", lineHeight: 1.55 }}>
          {props.summary}
        </p>
      </div>
    );
  },
});

const MetricTile = defineComponent({
  name: "MetricTile",
  description: "Displays a grounded metric with label, value, and source tag.",
  props: z.object({
    label: z.string(),
    value: z.string(),
    note: z.string().optional(),
    tone: z.string().optional(),
  }),
  component: ({ props }) => {
    const toneColor =
      props.tone === "positive"
        ? "var(--tf-green, #10b981)"
        : props.tone === "negative"
          ? "var(--tf-red, #f43f5e)"
          : props.tone === "accent"
            ? "var(--tf-cyan, #06b6d4)"
            : "var(--tf-text, #f1f5f9)";

    return (
      <div
        className="tf-card"
        style={{
          padding: "0.85rem 1rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.25rem",
        }}
      >
        <span style={{ fontSize: "0.75rem", color: "var(--tf-muted, #94a3b8)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
          {props.label}
        </span>
        <span className="tf-num" style={{ fontSize: "1.25rem", fontWeight: 700, color: toneColor }}>
          {props.value}
        </span>
        {props.note ? (
          <span style={{ fontSize: "0.76rem", color: "var(--tf-muted, #94a3b8)" }}>
            {props.note}
          </span>
        ) : null}
      </div>
    );
  },
});

const InsightBullet = defineComponent({
  name: "InsightBullet",
  description: "A grounded finding or risk bullet with optional verified source link.",
  props: z.object({
    category: z.string(),
    text: z.string(),
    sourceUrl: z.string().optional(),
  }),
  component: ({ props }) => {
    const href = safeUrl(props.sourceUrl);
    return (
      <div
        style={{
          padding: "0.65rem 0.85rem",
          borderRadius: "10px",
          background: "rgba(255,255,255,0.03)",
          border: "1px solid var(--tf-border, rgba(255,255,255,0.08))",
          display: "flex",
          flexDirection: "column",
          gap: "0.25rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--tf-cyan, #06b6d4)", textTransform: "uppercase" }}>
            {props.category}
          </span>
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: "0.74rem", color: "var(--tf-accent, #ff6b2c)", textDecoration: "underline" }}
            >
              Source ↗
            </a>
          ) : null}
        </div>
        <p style={{ fontSize: "0.88rem", color: "var(--tf-text, #f1f5f9)", lineHeight: 1.5 }}>
          {props.text}
        </p>
      </div>
    );
  },
});

const StrategistBoard = defineComponent({
  name: "StrategistBoard",
  description: "Root container composing decision banner, metric tiles, and grounded insights.",
  props: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    children: z.array(z.any()).optional(),
  }),
  component: ({ props, renderNode }) => {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.85rem",
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.15rem", fontWeight: 700 }}>{props.title}</h2>
          {props.subtitle ? (
            <p style={{ fontSize: "0.84rem", color: "var(--tf-muted, #94a3b8)", marginTop: "0.2rem" }}>
              {props.subtitle}
            </p>
          ) : null}
        </div>
        <div className="tf-decision-grid">
          {Array.isArray(props.children)
            ? props.children.map((child, idx) => (
                <React.Fragment key={idx}>{renderNode(child)}</React.Fragment>
              ))
            : null}
        </div>
      </div>
    );
  },
});

const WorkspaceAction = defineComponent({
  name: "WorkspaceAction",
  description: "Runs a user-initiated workspace action without another model call.",
  props: z.object({ label: z.string(), action: action(), status: z.string().optional() }),
  component: function WorkspaceActionView({props}) { const trigger=useTriggerAction(); return <div className="tf-card" style={{padding:"0.75rem",display:"flex",alignItems:"center",gap:"0.5rem",flexWrap:"wrap"}}><button type="button" className="tf-btn-primary" disabled={props.status==="loading"} onClick={()=>void trigger(props.label,undefined,props.action)}>{props.status==="loading"?"Working…":props.label}</button>{props.status==="success"&&<span role="status" style={{fontSize:"0.78rem",color:"#6ee7b7"}}>Done ✓</span>}{props.status==="error"&&<span role="alert" style={{fontSize:"0.78rem",color:"#fda4af"}}>Action failed. Retry.</span>}</div>; },
});

export const trendforgeLibrary = createLibrary({
  root: "StrategistBoard",
  components: [StrategistBoard, DecisionBanner, MetricTile, InsightBullet, WorkspaceAction],
});

export function buildGroundedOpenUILang(params: {
  niche: string;
  verdict: string;
  heatScore: number;
  confirmedCount: number;
  needsReviewCount: number;
  marginPct: number | null;
  downsideProfit: number | null;
  totalActualCostUsd: number;
  topPainPoints: string[];
  topSourceUrl?: string;
  canSave?: boolean;
  canOpenMargin?: boolean;
  canOpenCreative?: boolean;
}): string {
  const esc = (s: string | undefined | null) =>
    String(s ?? "")
      .replace(/[\u0000-\u001f\u007f]+/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/'/g, "\u2019")
      .trim();
  const safeHeat = Number.isFinite(params.heatScore) ? Math.round(params.heatScore) : 0;
  const safeCost = Number.isFinite(params.totalActualCostUsd)
    ? params.totalActualCostUsd
    : 0;
  const marginStr =
    params.marginPct !== null && Number.isFinite(params.marginPct)
      ? `${params.marginPct.toFixed(1)}%`
      : "Unknown";
  const downsideStr =
    params.downsideProfit !== null && Number.isFinite(params.downsideProfit)
      ? `$${params.downsideProfit.toFixed(2)}/unit`
      : "Unknown";
  const pain1 =
    params.topPainPoints?.[0] ||
    "Verify buyer complaints from live Reddit threads before ordering inventory.";
  const pain2 =
    params.topPainPoints?.[1] ||
    "Check pack-size and wattage equivalence between retail and 1688 listings.";
  const validatedSourceUrl = safeUrl(params.topSourceUrl);
  const urlArg = validatedSourceUrl ? `, "${esc(validatedSourceUrl)}"` : "";

  const extraNodes: string[] = [];
  const extraLines: string[] = [];
  if (params.canSave) {
    extraNodes.push("saveButton");
    extraLines.push(
      `save = Mutation("save_selected", {})`,
      `saveButton = WorkspaceAction("Save selected SKU", Action([@Run(save), @Run(watch)]), save.status)`
    );
  }
  if (params.canOpenMargin) {
    extraNodes.push("marginButton");
    extraLines.push(
      `openMargin = Mutation("open_margin_lab", {})`,
      `marginButton = WorkspaceAction("Stress-Test in Margin Lab", Action([@Run(openMargin)]), openMargin.status)`
    );
  }
  if (params.canOpenCreative) {
    extraNodes.push("creativeButton");
    extraLines.push(
      `openCreative = Mutation("open_creative_studio", {})`,
      `creativeButton = WorkspaceAction("Open Creative Studio", Action([@Run(openCreative)]), openCreative.status)`
    );
  }
  const extraRef = extraNodes.length > 0 ? `, ${extraNodes.join(", ")}` : "";

  return [
    `root = StrategistBoard("${esc(params.niche)}", "Monid scan", [banner, m1, m2, m3, i1, i2, watchTile${extraRef}])`,
    `banner = DecisionBanner("${esc(params.verdict)}", "Heat ${safeHeat}/100 · ${params.confirmedCount} matches", "${params.needsReviewCount} need review", "Monid receipts")`,
    `m1 = MetricTile("Base Contribution Margin", "${esc(marginStr)}", "After landed costs", "${params.marginPct !== null && params.marginPct > 15 ? "positive" : "negative"}")`,
    `m2 = MetricTile("Downside Stress Profit", "${esc(downsideStr)}", "-15% price, +25% CPA, +2% returns", "${params.downsideProfit !== null && params.downsideProfit > 0 ? "positive" : "negative"}")`,
    `m3 = MetricTile("Monid Settled Spend", "$${safeCost.toFixed(4)}", "Provider charges", "accent")`,
    `i1 = InsightBullet("Buyer Pain Signal", "${esc(pain1)}"${urlArg})`,
    `i2 = InsightBullet("Sourcing Guard", "${esc(pain2)}")`,
    `watch = Query("list_watchlist", {}, {countLabel: "Loading…"})`,
    `watchTile = MetricTile("Saved opportunities", watch.countLabel, "Watchlist", "accent")`,
    ...extraLines,
  ].join("\n");
}
