import type {
  MarginInput,
  MarginOutput,
  MarginScenario,
  MarginSensitivityPoint,
} from "../../types/trendforge";

const EXCLUDED_COSTS = [
  "Fixed overhead",
  "Income taxes",
  "Storage over 90 days",
];

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded =
    Math.round((value + Math.sign(value) * Number.EPSILON) * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

function finiteOrZero(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return value;
}

function computeScenario(params: {
  name: MarginScenario["name"];
  label: string;
  assumptionsNote: string;
  sellingPriceUsd: number;
  supplierUnitCostUsd: number;
  moq: number;
  freightPerUnitUsd: number;
  dutyRatePct: number;
  prepPerUnitUsd: number;
  marketplaceFeePct: number;
  paymentFeePct: number;
  adCpaUsd: number;
  returnRatePct: number;
  otherCostPerUnitUsd: number;
}): MarginScenario {
  const sellingPriceUsd = Math.max(0, finiteOrZero(params.sellingPriceUsd));
  const supplierUnitCostUsd = Math.max(0, finiteOrZero(params.supplierUnitCostUsd));
  const moq = Math.max(0, finiteOrZero(params.moq));
  const freightPerUnitUsd = Math.max(0, finiteOrZero(params.freightPerUnitUsd));
  const dutyRatePct = Math.max(0, finiteOrZero(params.dutyRatePct));
  const prepPerUnitUsd = Math.max(0, finiteOrZero(params.prepPerUnitUsd));
  const marketplaceFeePct = Math.max(0, finiteOrZero(params.marketplaceFeePct));
  const paymentFeePct = Math.max(0, finiteOrZero(params.paymentFeePct));
  const adCpaUsd = Math.max(0, finiteOrZero(params.adCpaUsd));
  const returnRatePct = Math.max(0, finiteOrZero(params.returnRatePct));
  const otherCostPerUnitUsd = Math.max(0, finiteOrZero(params.otherCostPerUnitUsd));

  const dutyPerUnit = supplierUnitCostUsd * (dutyRatePct / 100);
  const landedUnitCostUsd =
    supplierUnitCostUsd +
    freightPerUnitUsd +
    dutyPerUnit +
    prepPerUnitUsd +
    otherCostPerUnitUsd;

  const totalFeesPerUnitUsd =
    sellingPriceUsd * ((marketplaceFeePct + paymentFeePct) / 100);
  const expectedReturnCostPerUnitUsd =
    sellingPriceUsd * (returnRatePct / 100);

  const contributionProfitBeforeAds =
    sellingPriceUsd -
    landedUnitCostUsd -
    totalFeesPerUnitUsd -
    expectedReturnCostPerUnitUsd;

  const contributionProfitPerUnitUsd = contributionProfitBeforeAds - adCpaUsd;

  const contributionMarginPct =
    sellingPriceUsd > 0
      ? (contributionProfitPerUnitUsd / sellingPriceUsd) * 100
      : null;

  const combinedFeeAndReturnPct =
    marketplaceFeePct + paymentFeePct + returnRatePct;
  const rawDenominator = 1 - combinedFeeAndReturnPct / 100;
  const rawBreakEvenPrice =
    rawDenominator > 0
      ? (landedUnitCostUsd + adCpaUsd) / rawDenominator
      : 0;
  const breakEvenPriceUsd = Number.isFinite(rawBreakEvenPrice)
    ? rawBreakEvenPrice
    : 0;

  const rawBreakEvenRoas =
    contributionProfitBeforeAds > 1e-6 && sellingPriceUsd > 0
      ? sellingPriceUsd / contributionProfitBeforeAds
      : null;
  const breakEvenRoas =
    rawBreakEvenRoas !== null && Number.isFinite(rawBreakEvenRoas)
      ? rawBreakEvenRoas
      : null;

  const cashTiedUpUsd = landedUnitCostUsd * moq;
  const roiPct =
    landedUnitCostUsd > 0
      ? (contributionProfitPerUnitUsd / landedUnitCostUsd) * 100
      : null;

  const monthlyNetProfitAtMoqUsd = contributionProfitPerUnitUsd * moq;

  return {
    name: params.name,
    label: params.label,
    assumptionsNote: params.assumptionsNote,
    sellingPriceUsd: round2(sellingPriceUsd),
    adCpaUsd: round2(adCpaUsd),
    landedUnitCostUsd: round2(landedUnitCostUsd),
    totalFeesPerUnitUsd: round2(totalFeesPerUnitUsd),
    expectedReturnCostPerUnitUsd: round2(expectedReturnCostPerUnitUsd),
    contributionProfitPerUnitUsd: round2(contributionProfitPerUnitUsd),
    contributionMarginPct:
      contributionMarginPct !== null ? round2(contributionMarginPct) : null,
    roiPct: roiPct !== null ? round2(roiPct) : null,
    breakEvenPriceUsd: round2(breakEvenPriceUsd),
    breakEvenRoas: breakEvenRoas !== null ? round2(breakEvenRoas) : null,
    cashTiedUpUsd: round2(cashTiedUpUsd),
    monthlyNetProfitAtMoqUsd: round2(monthlyNetProfitAtMoqUsd),
    profitable: contributionProfitPerUnitUsd > 0,
  };
}

/**
 * Pure deterministic True Landed-Cost & Downside Margin calculator.
 * Zero LLM tokens used.
 */
export function calculateMargin(input: MarginInput): MarginOutput {
  const rawSellingPriceUsd = finiteOrZero(input.sellingPriceUsd);
  const rawSupplierUnitCostUsd = finiteOrZero(input.supplierUnitCostUsd);
  const rawMoq = finiteOrZero(input.moq);

  const sellingPriceUsd = Math.max(0, rawSellingPriceUsd);
  const supplierUnitCostUsd = Math.max(0, rawSupplierUnitCostUsd);
  const moq = Math.max(0, rawMoq);
  const freightPerUnitUsd = Math.max(0, finiteOrZero(input.freightPerUnitUsd));
  const dutyRatePct = Math.max(0, finiteOrZero(input.dutyRatePct));
  const prepPerUnitUsd = Math.max(0, finiteOrZero(input.prepPerUnitUsd));
  const marketplaceFeePct = Math.max(0, finiteOrZero(input.marketplaceFeePct));
  const paymentFeePct = Math.max(0, finiteOrZero(input.paymentFeePct));
  const adCpaUsd = Math.max(0, finiteOrZero(input.adCpaUsd));
  const returnRatePct = Math.max(0, finiteOrZero(input.returnRatePct));
  const otherCostPerUnitUsd = Math.max(
    0,
    finiteOrZero(input.otherCostPerUnitUsd ?? 0),
  );

  const shared = {
    supplierUnitCostUsd,
    moq,
    freightPerUnitUsd,
    dutyRatePct,
    prepPerUnitUsd,
    marketplaceFeePct,
    paymentFeePct,
    otherCostPerUnitUsd,
  };

  const base = computeScenario({
    ...shared,
    name: "base",
    label: "Base Case",
    assumptionsNote:
      "Current selling price, landed unit cost, ad CPA, and return assumptions.",
    sellingPriceUsd,
    adCpaUsd,
    returnRatePct,
  });

  const upside = computeScenario({
    ...shared,
    name: "upside",
    label: "Upside (+10% Price, -15% CPA)",
    assumptionsNote: "+10% retail price and -15% paid ad CPA.",
    sellingPriceUsd: sellingPriceUsd * 1.1,
    adCpaUsd: adCpaUsd * 0.85,
    returnRatePct,
  });

  const downside = computeScenario({
    ...shared,
    name: "downside",
    label: "Downside (-15% Price, +25% CPA, +2% Returns)",
    assumptionsNote: "-15% retail price, +25% ad CPA, and +2% return rate.",
    sellingPriceUsd: sellingPriceUsd * 0.85,
    adCpaUsd: adCpaUsd * 1.25,
    returnRatePct: returnRatePct + 2,
  });

  // 7 sensitivity points sweeping adCpaUsd from $0 to max($20, adCpaUsd * 2.5)
  const maxCpa = Math.max(20, Math.max(0, adCpaUsd) * 2.5);
  const sensitivityPoints: MarginSensitivityPoint[] = [];
  const pointCount = 7;

  const dutyPerUnit = Math.max(0, supplierUnitCostUsd) * (Math.max(0, dutyRatePct) / 100);
  const landedUnitCostRaw =
    Math.max(0, supplierUnitCostUsd) +
    Math.max(0, freightPerUnitUsd) +
    dutyPerUnit +
    Math.max(0, prepPerUnitUsd) +
    Math.max(0, otherCostPerUnitUsd);
  const safePrice = Math.max(0, sellingPriceUsd);
  const feesRaw =
    safePrice * ((Math.max(0, marketplaceFeePct) + Math.max(0, paymentFeePct)) / 100);
  const returnsRaw = safePrice * (Math.max(0, returnRatePct) / 100);
  const profitBeforeAdsRaw = safePrice - landedUnitCostRaw - feesRaw - returnsRaw;

  for (let i = 0; i < pointCount; i++) {
    const sweptCpa = (maxCpa * i) / (pointCount - 1);
    const profit = profitBeforeAdsRaw - sweptCpa;
    const marginPct = safePrice > 0 ? (profit / safePrice) * 100 : null;
    sensitivityPoints.push({
      adCpaUsd: round2(sweptCpa),
      profitPerUnitUsd: round2(profit),
      marginPct: marginPct !== null ? round2(marginPct) : null,
    });
  }

  const warnings: string[] = [];

  if (rawSellingPriceUsd <= 0) {
    warnings.push(
      "Retail selling price is $0 or negative. Margin percentage and break-even ROAS cannot be computed.",
    );
  }

  if (rawSupplierUnitCostUsd <= 0) {
    warnings.push(
      "Supplier unit cost is $0 or missing. True landed cost and ROI may be overstated.",
    );
  }

  if (rawMoq <= 0) {
    warnings.push("MOQ is 0 units; cash tied up in inventory is not modeled.");
  }

  const combinedFeeAndReturnPct =
    marketplaceFeePct + paymentFeePct + returnRatePct;
  if (combinedFeeAndReturnPct >= 100) {
    warnings.push(
      "Combined marketplace fees, payment fees, and return rate are 100% or higher; break-even is impossible at any selling price.",
    );
  } else if (combinedFeeAndReturnPct >= 95) {
    warnings.push(
      "Combined marketplace fees, payment fees, and return rate reach or exceed 95% of retail price.",
    );
  }

  if (rawSellingPriceUsd > 0 && base.profitable && !downside.profitable) {
    const downsideFormatted =
      downside.contributionProfitPerUnitUsd < 0
        ? `-$${Math.abs(downside.contributionProfitPerUnitUsd).toFixed(2)}`
        : `$${downside.contributionProfitPerUnitUsd.toFixed(2)}`;
    warnings.push(
      `Downside stress flips this SKU negative (${downsideFormatted}/unit) despite a positive base margin (+$${base.contributionProfitPerUnitUsd.toFixed(2)}/unit).`,
    );
  } else if (rawSellingPriceUsd > 0 && !base.profitable) {
    if (combinedFeeAndReturnPct >= 100) {
      warnings.push(
        `Base case loses $${Math.abs(base.contributionProfitPerUnitUsd).toFixed(2)} per unit. Reduce combined fees and return rate below 100% before sourcing.`,
      );
    } else {
      warnings.push(
        `Base case loses $${Math.abs(base.contributionProfitPerUnitUsd).toFixed(2)} per unit. Raise price to at least $${base.breakEvenPriceUsd.toFixed(2)} or cut landed/ad costs before sourcing.`,
      );
    }
  }

  if (base.cashTiedUpUsd >= 5000) {
    warnings.push(
      `MOQ ties up $${base.cashTiedUpUsd.toLocaleString("en-US")} in upfront landed inventory cost.`,
    );
  }

  const hasUnknownOrigin = Boolean(
    input.origins &&
      Object.values(input.origins).some((origin) => origin === "unknown"),
  );

  const assumptionsIncomplete =
    rawSellingPriceUsd <= 0 ||
    rawSupplierUnitCostUsd <= 0 ||
    rawMoq <= 0 ||
    hasUnknownOrigin;

  return {
    base,
    upside,
    downside,
    sensitivityPoints,
    warnings,
    assumptionsIncomplete,
    excludedCosts: [...EXCLUDED_COSTS],
    computedAt: new Date().toISOString(),
    llmTokensUsed: 0,
  };
}
