"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type {
  MarginInput,
  MarginOutput,
  MarginScenario,
  MarginSensitivityPoint,
  ValueOrigin,
} from "@/types/trendforge";

export interface MarginSlidersProps {
  initialInput: MarginInput;
  onMarginChange?: (input: MarginInput, output: MarginOutput) => void;
  onForgeCreative?: (input: MarginInput, output: MarginOutput) => void;
}

type NumericMarginField =
  | "sellingPriceUsd"
  | "supplierUnitCostUsd"
  | "moq"
  | "freightPerUnitUsd"
  | "dutyRatePct"
  | "prepPerUnitUsd"
  | "marketplaceFeePct"
  | "paymentFeePct"
  | "adCpaUsd"
  | "returnRatePct";

interface SliderConfig {
  field: NumericMarginField;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: "$" | "%" | "units";
  defaultOrigin: ValueOrigin;
}

const SLIDER_CONFIGS: SliderConfig[] = [
  {
    field: "sellingPriceUsd",
    label: "Retail Selling Price",
    min: 5,
    max: 150,
    step: 0.5,
    unit: "$",
    defaultOrigin: "observed",
  },
  {
    field: "supplierUnitCostUsd",
    label: "1688 Supplier Unit Cost",
    min: 0.5,
    max: 60,
    step: 0.25,
    unit: "$",
    defaultOrigin: "observed",
  },
  {
    field: "moq",
    label: "MOQ (Units)",
    min: 10,
    max: 1000,
    step: 10,
    unit: "units",
    defaultOrigin: "user_assumption",
  },
  {
    field: "freightPerUnitUsd",
    label: "Freight / Unit",
    min: 0,
    max: 25,
    step: 0.25,
    unit: "$",
    defaultOrigin: "estimated",
  },
  {
    field: "dutyRatePct",
    label: "Import Duty / Tariff",
    min: 0,
    max: 45,
    step: 0.5,
    unit: "%",
    defaultOrigin: "estimated",
  },
  {
    field: "prepPerUnitUsd",
    label: "Prep & Packaging / Unit",
    min: 0,
    max: 10,
    step: 0.1,
    unit: "$",
    defaultOrigin: "user_assumption",
  },
  {
    field: "marketplaceFeePct",
    label: "Marketplace Referral Fee",
    min: 0,
    max: 30,
    step: 0.5,
    unit: "%",
    defaultOrigin: "estimated",
  },
  {
    field: "paymentFeePct",
    label: "Payment Processing Fee",
    min: 0,
    max: 8,
    step: 0.1,
    unit: "%",
    defaultOrigin: "estimated",
  },
  {
    field: "adCpaUsd",
    label: "Paid Ad CPA / Order",
    min: 0,
    max: 45,
    step: 0.5,
    unit: "$",
    defaultOrigin: "user_assumption",
  },
  {
    field: "returnRatePct",
    label: "Expected Return Rate",
    min: 0,
    max: 30,
    step: 0.5,
    unit: "%",
    defaultOrigin: "user_assumption",
  },
];

const ORIGIN_META: Record<ValueOrigin, { label: string; badgeClass: string }> = {
  observed: { label: "Observed", badgeClass: "tf-badge tf-badge--emerald" },
  user_assumption: {
    label: "Assumption",
    badgeClass: "tf-badge tf-badge--cyan",
  },
  estimated: { label: "Estimated", badgeClass: "tf-badge tf-badge--amber" },
  unknown: { label: "Unknown", badgeClass: "tf-badge tf-badge--rose" },
};

function toFiniteNumberOrNull(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const parsed = Number(v);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function round2(n: number): number {
  const safe = toFiniteNumberOrNull(n) ?? 0;
  return Math.round(safe * 100) / 100;
}

function buildScenario(
  name: MarginScenario["name"],
  label: string,
  assumptionsNote: string,
  input: MarginInput,
  priceMult: number,
  cpaMult: number,
  returnDeltaPct: number
): MarginScenario {
  const sellingPriceUsd = Math.max(0.01, round2(input.sellingPriceUsd * priceMult));
  const adCpaUsd = Math.max(0, round2(input.adCpaUsd * cpaMult));
  const returnRatePct = Math.max(
    0,
    Math.min(80, input.returnRatePct + returnDeltaPct)
  );
  const dutyPerUnit = input.supplierUnitCostUsd * (input.dutyRatePct / 100);
  const landedUnitCostUsd = round2(
    input.supplierUnitCostUsd +
      input.freightPerUnitUsd +
      dutyPerUnit +
      input.prepPerUnitUsd +
      (input.otherCostPerUnitUsd ?? 0)
  );
  const feePct = (input.marketplaceFeePct + input.paymentFeePct) / 100;
  const totalFeesPerUnitUsd = round2(sellingPriceUsd * feePct);
  const expectedReturnCostPerUnitUsd = round2(
    (returnRatePct / 100) * (landedUnitCostUsd + sellingPriceUsd * 0.15)
  );
  const contributionProfitPerUnitUsd = round2(
    sellingPriceUsd -
      landedUnitCostUsd -
      totalFeesPerUnitUsd -
      adCpaUsd -
      expectedReturnCostPerUnitUsd
  );
  const contributionMarginPct =
    sellingPriceUsd > 0
      ? round2((contributionProfitPerUnitUsd / sellingPriceUsd) * 100)
      : null;
  const totalUnitCapital = landedUnitCostUsd + adCpaUsd;
  const roiPct =
    totalUnitCapital > 0
      ? round2((contributionProfitPerUnitUsd / totalUnitCapital) * 100)
      : null;

  const denom = Math.max(0.05, 1 - feePct);
  const breakEvenPriceUsd = round2(
    (landedUnitCostUsd + adCpaUsd + expectedReturnCostPerUnitUsd) / denom
  );
  const preAdContribution =
    sellingPriceUsd -
    landedUnitCostUsd -
    totalFeesPerUnitUsd -
    expectedReturnCostPerUnitUsd;
  const breakEvenRoas =
    preAdContribution > 0
      ? round2(sellingPriceUsd / preAdContribution)
      : null;

  const moq = Math.max(1, Math.round(input.moq));
  const cashTiedUpUsd = round2(landedUnitCostUsd * moq);
  const monthlyNetProfitAtMoqUsd = round2(contributionProfitPerUnitUsd * moq);

  return {
    name,
    label,
    assumptionsNote,
    sellingPriceUsd,
    adCpaUsd,
    landedUnitCostUsd,
    totalFeesPerUnitUsd,
    expectedReturnCostPerUnitUsd,
    contributionProfitPerUnitUsd,
    contributionMarginPct,
    roiPct,
    breakEvenPriceUsd,
    breakEvenRoas,
    cashTiedUpUsd,
    monthlyNetProfitAtMoqUsd,
    profitable: contributionProfitPerUnitUsd > 0,
  };
}

function computeLocalMarginPreview(input: MarginInput): MarginOutput {
  const base = buildScenario(
    "base",
    "Base Case",
    "Current observed & assumed inputs",
    input,
    1,
    1,
    0
  );
  const upside = buildScenario(
    "upside",
    "Upside",
    "+8% price power · -20% ad CPA",
    input,
    1.08,
    0.8,
    -1
  );
  const downside = buildScenario(
    "downside",
    "Downside Stress",
    "-10% price pressure · +35% CPA · +4% returns",
    input,
    0.9,
    1.35,
    4
  );

  const maxCpa = Math.max(20, Math.ceil(input.sellingPriceUsd * 0.75));
  const steps = 12;
  const sensitivityPoints: MarginSensitivityPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const adCpaUsd = round2((maxCpa / steps) * i);
    const profitPerUnitUsd = round2(
      base.sellingPriceUsd -
        base.landedUnitCostUsd -
        base.totalFeesPerUnitUsd -
        base.expectedReturnCostPerUnitUsd -
        adCpaUsd
    );
    const marginPct =
      base.sellingPriceUsd > 0
        ? round2((profitPerUnitUsd / base.sellingPriceUsd) * 100)
        : null;
    sensitivityPoints.push({ adCpaUsd, profitPerUnitUsd, marginPct });
  }

  const warnings: string[] = [];
  if (!base.profitable) {
    warnings.push("Base case is unprofitable after landed cost, fees, and ad CPA.");
  } else if (!downside.profitable) {
    warnings.push(
      "Downside stress flips this deal negative — sensitive to PPC inflation or price cuts."
    );
  }
  if (base.cashTiedUpUsd > 500) {
    warnings.push(
      `MOQ ties up $${base.cashTiedUpUsd.toFixed(0)} in inventory capital (above a $500 starter budget).`
    );
  }

  return {
    base,
    upside,
    downside,
    sensitivityPoints,
    warnings,
    assumptionsIncomplete: input.sellingPriceUsd <= 0 || input.supplierUnitCostUsd <= 0,
    excludedCosts: [
      "Fixed monthly software/storefront subscriptions",
      "Samples, photography, and upfront trademark/LLC fees",
    ],
    computedAt: new Date().toISOString(),
    llmTokensUsed: 0,
  };
}

function formatMoney(n: unknown): string {
  const safe = toFiniteNumberOrNull(n);
  if (safe === null) return "N/A";
  const sign = safe < 0 ? "-" : "";
  return `${sign}$${Math.abs(safe).toFixed(2)}`;
}

export function MarginSliders({
  initialInput,
  onMarginChange,
  onForgeCreative,
}: MarginSlidersProps) {
  const [input, setInput] = useState<MarginInput>(initialInput);
  const [output, setOutput] = useState<MarginOutput>(() =>
    computeLocalMarginPreview(initialInput)
  );
  const [syncStatus, setSyncStatus] = useState<"synced" | "syncing" | "local">(
    "local"
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const onMarginChangeRef = useRef(onMarginChange);
  onMarginChangeRef.current = onMarginChange;
  const lastEmittedInputRef = useRef<MarginInput | null>(null);

  // Sync if parent selects a new SKU or updates external inputs (ignoring our own echoes)
  useEffect(() => {
    if (lastEmittedInputRef.current === initialInput) return;
    setInput(initialInput);
    const preview = computeLocalMarginPreview(initialInput);
    setOutput(preview);
    setSyncStatus("local");
  }, [initialInput]);

  // Debounced deterministic POST /api/margin with instant local fallback
  useEffect(() => {
    const localPreview = computeLocalMarginPreview(input);
    setOutput(localPreview);
    lastEmittedInputRef.current = input;
    onMarginChangeRef.current?.(input, localPreview);

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSyncStatus("syncing");
      try {
        const res = await fetch("/api/margin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
          signal: controller.signal,
        });
        if (!res.ok) {
          setSyncStatus("local");
          return;
        }
        const serverData = (await res.json()) as MarginOutput;
        if (serverData && serverData.base && serverData.downside) {
          setOutput(serverData);
          setSyncStatus("synced");
          lastEmittedInputRef.current = input;
          onMarginChangeRef.current?.(input, serverData);
        } else {
          setSyncStatus("local");
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSyncStatus("local");
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [input]);

  const handleFieldChange = (field: NumericMarginField, rawValue: number) => {
    const safeVal = Number.isFinite(rawValue) ? Math.max(0, rawValue) : 0;
    setInput((prev) => ({
      ...prev,
      [field]: field === "moq" ? Math.max(1, Math.round(safeVal)) : safeVal,
      origins: {
        ...prev.origins,
        [field]: "user_assumption",
      },
    }));
  };

  // Interactive SVG CPA Sensitivity Curve geometry
  const chart = useMemo(() => {
    const pts = (output.sensitivityPoints ?? [])
      .map((p) => {
        const adCpaUsd = toFiniteNumberOrNull(p.adCpaUsd);
        const profitPerUnitUsd = toFiniteNumberOrNull(p.profitPerUnitUsd);
        if (adCpaUsd === null || profitPerUnitUsd === null) return null;
        return { adCpaUsd, profitPerUnitUsd };
      })
      .filter((p): p is { adCpaUsd: number; profitPerUnitUsd: number } => p !== null);
    const width = 540;
    const height = 190;
    const pad = { top: 18, right: 20, bottom: 28, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const safeInputCpa = Math.max(0, toFiniteNumberOrNull(input.adCpaUsd) ?? 0);
    const safeCurrentProfit =
      toFiniteNumberOrNull(output.base.contributionProfitPerUnitUsd) ?? 0;

    const maxCpa = Math.max(
      1,
      ...pts.map((p) => p.adCpaUsd),
      safeInputCpa
    );
    const profits = [...pts.map((p) => p.profitPerUnitUsd), safeCurrentProfit];
    const minY = Math.min(-2, ...profits);
    const maxY = Math.max(4, ...profits);
    const ySpan = Math.max(1, maxY - minY);

    const xOf = (cpa: number) =>
      pad.left + (Math.max(0, Math.min(maxCpa, cpa)) / maxCpa) * plotW;
    const yOf = (profit: number) =>
      pad.top + ((maxY - profit) / ySpan) * plotH;

    const zeroY = yOf(0);
    const polylinePoints = pts
      .map(
        (p) =>
          `${xOf(p.adCpaUsd).toFixed(1)},${yOf(p.profitPerUnitUsd).toFixed(1)}`
      )
      .join(" ");

    // Break-even CPA (profit = 0)
    const rawBreakEven =
      (toFiniteNumberOrNull(output.base.sellingPriceUsd) ?? 0) -
      (toFiniteNumberOrNull(output.base.landedUnitCostUsd) ?? 0) -
      (toFiniteNumberOrNull(output.base.totalFeesPerUnitUsd) ?? 0) -
      (toFiniteNumberOrNull(output.base.expectedReturnCostPerUnitUsd) ?? 0);
    const breakEvenCpa = Math.max(0, round2(rawBreakEven));
    const breakEvenX =
      breakEvenCpa >= 0 && breakEvenCpa <= maxCpa ? xOf(breakEvenCpa) : null;

    const currentX = xOf(safeInputCpa);
    const currentY = yOf(safeCurrentProfit);

    return {
      width,
      height,
      pad,
      plotW,
      plotH,
      maxCpa,
      minY,
      maxY,
      zeroY,
      polylinePoints,
      breakEvenCpa,
      breakEvenX,
      currentX,
      currentY,
      xOf,
      yOf,
    };
  }, [output, input.adCpaUsd]);

  const downsideFlipTrap = output.base.profitable && !output.downside.profitable;
  const scenarios: MarginScenario[] = [
    output.base,
    output.upside,
    output.downside,
  ];
  const hoveredPoint =
    hoverIdx !== null ? output.sensitivityPoints[hoverIdx] ?? null : null;

  return (
    <section className="tf-card tf-stack" aria-label="Zero-LLM Margin Simulator">
      {/* Header */}
      <div className="tf-between">
        <div>
          <div className="tf-row" style={{ gap: 8, marginBottom: 4 }}>
            <span className="tf-zero-llm-badge">
              ⚡ 0 LLM Tokens · Deterministic Query()
            </span>
            <span className="tf-badge tf-badge--muted tf-mono">
              {syncStatus === "synced"
                ? "Synced /api/margin"
                : syncStatus === "syncing"
                  ? "Syncing…"
                  : "Instant preview"}
            </span>
          </div>
          <h2 className="tf-card-title">
            True Landed-Cost & Downside Margin Simulator
            {input.skuTitle ? ` · ${input.skuTitle}` : ""}
          </h2>
        </div>

        {onForgeCreative && (
          <button
            type="button"
            className="tf-btn tf-btn--primary"
            onClick={() => onForgeCreative(input, output)}
          >
            Forge Ad Creatives →
          </button>
        )}
      </div>

      {/* Trap Alert when Base is green but Downside flips red */}
      {downsideFlipTrap && (
        <div className="tf-alert tf-alert--rose" role="alert">
          <div>
            <strong>Downside Stress Trap Detected:</strong> This SKU looks
            profitable in Base ({formatMoney(output.base.contributionProfitPerUnitUsd)}
            /unit), but flips unprofitable in Downside (
            {formatMoney(output.downside.contributionProfitPerUnitUsd)}/unit) if
            ad CPA rises 35% or price drops 10%.
          </div>
        </div>
      )}

      {/* Main Split Layout: Sliders Left, KPIs + Scenarios + Curve Right */}
      <div className="tf-margin-layout">
        {/* Controls Column */}
        <div className="tf-stack-sm">
          {SLIDER_CONFIGS.map((cfg) => {
            const val = input[cfg.field];
            const origin = input.origins?.[cfg.field] ?? cfg.defaultOrigin;
            const originMeta = ORIGIN_META[origin] ?? ORIGIN_META.estimated;
            const sliderMax = Math.max(cfg.max, Math.ceil(val * 1.4));
            const inputId = `tf-slider-${cfg.field}`;

            return (
              <div key={cfg.field} className="tf-slider-group">
                <div className="tf-between" style={{ gap: 6 }}>
                  <div className="tf-row" style={{ gap: 6 }}>
                    <label
                      htmlFor={inputId}
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "var(--tf-text-secondary)",
                      }}
                    >
                      {cfg.label}
                    </label>
                    <span className={originMeta.badgeClass}>
                      {originMeta.label}
                    </span>
                  </div>

                  <div className="tf-row" style={{ gap: 4 }}>
                    {cfg.unit === "$" && (
                      <span className="tf-dim" style={{ fontSize: 12 }}>
                        $
                      </span>
                    )}
                    <input
                      type="number"
                      aria-label={`${cfg.label} value`}
                      className="tf-number-input"
                      min={0}
                      step={cfg.step}
                      value={Number.isFinite(val) ? val : 0}
                      onChange={(e) =>
                        handleFieldChange(cfg.field, parseFloat(e.target.value))
                      }
                    />
                    {cfg.unit === "%" && (
                      <span className="tf-dim" style={{ fontSize: 12 }}>
                        %
                      </span>
                    )}
                  </div>
                </div>

                <input
                  id={inputId}
                  type="range"
                  className="tf-slider"
                  min={cfg.min}
                  max={sliderMax}
                  step={cfg.step}
                  value={
                    Number.isFinite(val)
                      ? Math.min(sliderMax, Math.max(cfg.min, val))
                      : cfg.min
                  }
                  onChange={(e) =>
                    handleFieldChange(cfg.field, parseFloat(e.target.value))
                  }
                />
              </div>
            );
          })}
        </div>

        {/* Analytics Column */}
        <div className="tf-stack">
          {/* KPI Strip */}
          <div className="tf-kpi-strip">
            <div className="tf-kpi-tile">
              <span className="tf-kpi-label">Landed Cost / Unit</span>
              <span className="tf-kpi-value tf-num">
                {formatMoney(output.base.landedUnitCostUsd)}
              </span>
            </div>

            <div className="tf-kpi-tile">
              <span className="tf-kpi-label">Net Profit / Unit</span>
              <span
                className={`tf-kpi-value tf-num ${
                  output.base.profitable ? "tf-text-emerald" : "tf-text-rose"
                }`}
              >
                {formatMoney(output.base.contributionProfitPerUnitUsd)}
              </span>
            </div>

            <div className="tf-kpi-tile">
              <span className="tf-kpi-label">Contribution Margin</span>
              <span
                className={`tf-kpi-value tf-num ${
                  output.base.profitable ? "tf-text-emerald" : "tf-text-rose"
                }`}
              >
                {(() => {
                  const pct = toFiniteNumberOrNull(output.base.contributionMarginPct);
                  return pct !== null ? `${pct.toFixed(1)}%` : "N/A";
                })()}
              </span>
            </div>

            <div className="tf-kpi-tile">
              <span className="tf-kpi-label">Break-Even Price</span>
              <span className="tf-kpi-value tf-num">
                {formatMoney(output.base.breakEvenPriceUsd)}
              </span>
            </div>

            <div className="tf-kpi-tile">
              <span className="tf-kpi-label">Break-Even ROAS</span>
              <span className="tf-kpi-value tf-num tf-text-cyan">
                {(() => {
                  const roas = toFiniteNumberOrNull(output.base.breakEvenRoas);
                  return roas !== null ? `${roas.toFixed(2)}x` : "N/A";
                })()}
              </span>
            </div>

            <div className="tf-kpi-tile">
              <span className="tf-kpi-label">Cash Tied Up (MOQ)</span>
              <span className="tf-kpi-value tf-num tf-text-amber">
                {formatMoney(output.base.cashTiedUpUsd)}
              </span>
            </div>
          </div>

          {/* 3-Column Scenario Cards: Base / Upside / Downside */}
          <div className="tf-scenario-grid">
            {scenarios.map((sc) => {
              const isFlipRed = sc.name === "downside" && downsideFlipTrap;
              return (
                <div
                  key={sc.name}
                  className={`tf-scenario-card ${
                    sc.profitable
                      ? "tf-scenario-card--profit"
                      : "tf-scenario-card--loss"
                  }`}
                >
                  <div className="tf-between" style={{ gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                      {sc.label}
                    </span>
                    <span
                      className={`tf-badge ${
                        sc.profitable ? "tf-badge--emerald" : "tf-badge--rose"
                      }`}
                    >
                      {isFlipRed
                        ? "Flips Red!"
                        : sc.profitable
                          ? "Profitable"
                          : "Loss"}
                    </span>
                  </div>

                  <div
                    className={`tf-num ${
                      sc.profitable ? "tf-text-emerald" : "tf-text-rose"
                    }`}
                    style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}
                  >
                    {formatMoney(sc.contributionProfitPerUnitUsd)}
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 500,
                        color: "var(--tf-text-muted)",
                      }}
                    >
                      /unit
                    </span>
                  </div>

                  <div
                    className="tf-stack-sm"
                    style={{ gap: 3, fontSize: 11.5, color: "var(--tf-text-muted)" }}
                  >
                    <div className="tf-between">
                      <span>Margin</span>
                      <span className="tf-mono">
                        {(() => {
                          const pct = toFiniteNumberOrNull(sc.contributionMarginPct);
                          return pct !== null ? `${pct.toFixed(1)}%` : "N/A";
                        })()}
                      </span>
                    </div>
                    <div className="tf-between">
                      <span>ROI</span>
                      <span className="tf-mono">
                        {(() => {
                          const roi = toFiniteNumberOrNull(sc.roiPct);
                          return roi !== null ? `${roi.toFixed(1)}%` : "N/A";
                        })()}
                      </span>
                    </div>
                    <div className="tf-between">
                      <span>Net @ MOQ</span>
                      <span className="tf-mono">
                        {formatMoney(sc.monthlyNetProfitAtMoqUsd)}
                      </span>
                    </div>
                  </div>

                  <p style={{ fontSize: 11, color: "var(--tf-text-dim)" }}>
                    {sc.assumptionsNote}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Interactive SVG CPA Sensitivity Curve */}
          <div className="tf-chart-card tf-stack-sm">
            <div className="tf-between">
              <div>
                <h3 style={{ fontSize: 13.5, fontWeight: 600 }}>
                  Ad CPA Sensitivity Curve
                </h3>
                <p style={{ fontSize: 11.5, color: "var(--tf-text-muted)" }}>
                  Profit/unit as paid acquisition cost rises · Break-even CPA:{" "}
                  <strong className="tf-mono tf-text-amber">
                    ${chart.breakEvenCpa.toFixed(2)}
                  </strong>
                </p>
              </div>
              {hoveredPoint && (() => {
                const cpa = toFiniteNumberOrNull(hoveredPoint.adCpaUsd);
                if (cpa === null) return null;
                return (
                  <span className="tf-badge tf-badge--cyan tf-mono">
                    CPA ${cpa.toFixed(2)} →{" "}
                    {formatMoney(hoveredPoint.profitPerUnitUsd)}/unit
                  </span>
                );
              })()}
            </div>

            <svg
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              style={{ width: "100%", height: "auto", overflow: "visible" }}
              role="img"
              aria-label={`Ad CPA sensitivity curve with break-even CPA at $${chart.breakEvenCpa.toFixed(2)}`}
            >
              {/* Zero-profit horizontal dashed line */}
              <line
                x1={chart.pad.left}
                y1={chart.zeroY}
                x2={chart.width - chart.pad.right}
                y2={chart.zeroY}
                stroke="rgba(255,255,255,0.22)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={chart.pad.left - 8}
                y={chart.zeroY + 4}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="10"
              >
                $0
              </text>
              <text
                x={chart.pad.left - 8}
                y={chart.pad.top + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
              >
                ${Math.round(chart.maxY)}
              </text>
              <text
                x={chart.pad.left - 8}
                y={chart.height - chart.pad.bottom}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
              >
                ${Math.round(chart.minY)}
              </text>

              {/* Break-even CPA vertical marker */}
              {chart.breakEvenX !== null && (
                <>
                  <line
                    x1={chart.breakEvenX}
                    y1={chart.pad.top}
                    x2={chart.breakEvenX}
                    y2={chart.height - chart.pad.bottom}
                    stroke="#f59e0b"
                    strokeDasharray="3 3"
                    strokeWidth="1.2"
                  />
                  <circle
                    cx={chart.breakEvenX}
                    cy={chart.zeroY}
                    r="4.5"
                    fill="#f59e0b"
                    stroke="#090b10"
                    strokeWidth="1.5"
                  />
                </>
              )}

              {/* Sensitivity polyline */}
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chart.polylinePoints}
              />

              {/* Interactive points */}
              {(output.sensitivityPoints ?? []).map((pt, idx) => {
                const cpa = toFiniteNumberOrNull(pt.adCpaUsd);
                const profit = toFiniteNumberOrNull(pt.profitPerUnitUsd);
                if (cpa === null || profit === null) {
                  return null;
                }
                const cx = chart.xOf(cpa);
                const cy = chart.yOf(profit);
                const isHovered = hoverIdx === idx;
                return (
                  <circle
                    key={`${idx}-${cpa}`}
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 5.5 : 3}
                    fill={profit >= 0 ? "#10b981" : "#f43f5e"}
                    stroke="#090b10"
                    strokeWidth="1.2"
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoverIdx(idx)}
                    onMouseLeave={() => setHoverIdx(null)}
                  />
                );
              })}

              {/* Current Ad CPA marker */}
              <circle
                cx={chart.currentX}
                cy={chart.currentY}
                r="6"
                fill="#ff6b2c"
                stroke="#ffffff"
                strokeWidth="2"
              />

              {/* X-axis labels */}
              <text
                x={chart.pad.left}
                y={chart.height - 6}
                fill="#64748b"
                fontSize="10"
              >
                $0 CPA
              </text>
              <text
                x={chart.width - chart.pad.right}
                y={chart.height - 6}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
              >
                ${chart.maxCpa.toFixed(0)} CPA
              </text>
            </svg>
          </div>

          {/* Warnings & Excluded Costs */}
          {output.warnings.length > 0 && (
            <div className="tf-alert tf-alert--amber">
              <div className="tf-stack-sm" style={{ gap: 3 }}>
                {output.warnings.map((w, i) => (
                  <div key={`${i}-${w.slice(0, 16)}`}>• {w}</div>
                ))}
              </div>
            </div>
          )}

          {output.excludedCosts.length > 0 && (
            <div style={{ fontSize: 11.5, color: "var(--tf-text-dim)" }}>
              Excluded from unit contribution: {output.excludedCosts.join(" · ")}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default MarginSliders;
