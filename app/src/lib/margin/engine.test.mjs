import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateMargin } from "./engine.ts";

describe("calculateMargin (True Landed-Cost & Downside Engine)", () => {
  it("computes golden landed-cost, contribution profit, ROI, and break-even values", () => {
    const result = calculateMargin({
      skuTitle: "Portable Blender 380ml",
      sellingPriceUsd: 35,
      supplierUnitCostUsd: 6,
      moq: 100,
      freightPerUnitUsd: 2.5,
      dutyRatePct: 10, // $0.60
      prepPerUnitUsd: 1.0,
      marketplaceFeePct: 15, // $5.25
      paymentFeePct: 3, // $1.05 -> total fees = $6.30
      adCpaUsd: 8,
      returnRatePct: 5, // $1.75
      otherCostPerUnitUsd: 0.4,
    });

    // landed = 6 + 2.5 + 0.6 + 1.0 + 0.4 = 10.50
    assert.equal(result.base.landedUnitCostUsd, 10.5);
    assert.equal(result.base.totalFeesPerUnitUsd, 6.3);
    assert.equal(result.base.expectedReturnCostPerUnitUsd, 1.75);

    // profit = 35 - 10.50 - 6.30 - 8 - 1.75 = 8.45
    assert.equal(result.base.contributionProfitPerUnitUsd, 8.45);
    // marginPct = 8.45 / 35 * 100 = 24.1428... -> 24.14
    assert.equal(result.base.contributionMarginPct, 24.14);
    // roiPct = 8.45 / 10.50 * 100 = 80.476... -> 80.48
    assert.equal(result.base.roiPct, 80.48);
    // cashTiedUp = 10.50 * 100 = 1050
    assert.equal(result.base.cashTiedUpUsd, 1050);
    assert.equal(result.base.monthlyNetProfitAtMoqUsd, 845);
    assert.equal(result.base.profitable, true);

    // breakEvenPrice = (10.50 + 8) / (1 - 0.23) = 18.50 / 0.77 = 24.0259... -> 24.03
    assert.equal(result.base.breakEvenPriceUsd, 24.03);
    // profitBeforeAds = 35 - 10.50 - 6.30 - 1.75 = 16.45; ROAS = 35 / 16.45 = 2.1276... -> 2.13
    assert.equal(result.base.breakEvenRoas, 2.13);

    assert.equal(result.llmTokensUsed, 0);
    assert.deepEqual(result.excludedCosts, [
      "Fixed overhead",
      "Income taxes",
      "Storage over 90 days",
    ]);
    assert.equal(result.sensitivityPoints.length, 7);
    assert.equal(result.sensitivityPoints[0].adCpaUsd, 0);
    assert.equal(result.sensitivityPoints[6].adCpaUsd, 20);
  });

  it("yields ~0 contribution profit when selling at breakEvenPriceUsd", () => {
    const baseInput = {
      sellingPriceUsd: 40,
      supplierUnitCostUsd: 8,
      moq: 50,
      freightPerUnitUsd: 3,
      dutyRatePct: 12,
      prepPerUnitUsd: 1.5,
      marketplaceFeePct: 15,
      paymentFeePct: 2.9,
      adCpaUsd: 9,
      returnRatePct: 4,
    };

    const initial = calculateMargin(baseInput);
    const atBreakEven = calculateMargin({
      ...baseInput,
      sellingPriceUsd: initial.base.breakEvenPriceUsd,
    });

    assert.ok(
      Math.abs(atBreakEven.base.contributionProfitPerUnitUsd) <= 0.02,
      `Expected profit near 0 at break-even price, got ${atBreakEven.base.contributionProfitPerUnitUsd}`,
    );
  });

  it("handles zero and negative selling prices safely without NaN or Infinity", () => {
    for (const badPrice of [0, -15]) {
      const result = calculateMargin({
        sellingPriceUsd: badPrice,
        supplierUnitCostUsd: 5,
        moq: 50,
        freightPerUnitUsd: 2,
        dutyRatePct: 10,
        prepPerUnitUsd: 1,
        marketplaceFeePct: 15,
        paymentFeePct: 3,
        adCpaUsd: 6,
        returnRatePct: 5,
      });

      assert.equal(result.base.contributionMarginPct, null);
      assert.equal(result.base.breakEvenRoas, null);
      assert.equal(result.base.profitable, false);
      assert.equal(result.assumptionsIncomplete, true);
      assert.ok(result.warnings.length > 0);
      assert.ok(Number.isFinite(result.base.breakEvenPriceUsd));
    }
  });

  it("reduces profit and margin when landed costs or ad CPA increase", () => {
    const baseInput = {
      sellingPriceUsd: 45,
      supplierUnitCostUsd: 7,
      moq: 100,
      freightPerUnitUsd: 2,
      dutyRatePct: 8,
      prepPerUnitUsd: 1,
      marketplaceFeePct: 15,
      paymentFeePct: 3,
      adCpaUsd: 8,
      returnRatePct: 4,
    };

    const lowCost = calculateMargin(baseInput);
    const higherCost = calculateMargin({
      ...baseInput,
      freightPerUnitUsd: 5,
      adCpaUsd: 12,
    });

    assert.ok(
      higherCost.base.contributionProfitPerUnitUsd <
        lowCost.base.contributionProfitPerUnitUsd,
    );
    assert.ok(
      (higherCost.base.contributionMarginPct ?? -999) <
        (lowCost.base.contributionMarginPct ?? -999),
    );
    assert.ok(
      higherCost.upside.contributionProfitPerUnitUsd >
        higherCost.base.contributionProfitPerUnitUsd,
    );
    assert.ok(
      higherCost.downside.contributionProfitPerUnitUsd <
        higherCost.base.contributionProfitPerUnitUsd,
    );
  });

  it("flips a thin positive base margin negative in the downside stress scenario and emits a warning", () => {
    const result = calculateMargin({
      sellingPriceUsd: 28,
      supplierUnitCostUsd: 6,
      moq: 100,
      freightPerUnitUsd: 2.5,
      dutyRatePct: 10,
      prepPerUnitUsd: 1,
      marketplaceFeePct: 15,
      paymentFeePct: 3,
      adCpaUsd: 9.5,
      returnRatePct: 5,
    });

    assert.equal(result.base.profitable, true);
    assert.equal(result.downside.profitable, false);
    assert.ok(
      result.warnings.some((w) => w.toLowerCase().includes("downside")),
      `Expected a downside warning, got: ${JSON.stringify(result.warnings)}`,
    );
  });
});
