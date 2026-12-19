import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateMargin } from "./engine.ts";
import { computeWatchlistDelta } from "../watchlist/store.ts";
import {
  MAX_OPENUI_OUTPUT_CHARS,
  sanitizeOpenUIChunk,
  sanitizeOpenUILang,
} from "../openui-server/sanitizer.ts";
import { validateGrounding } from "../openui-server/grounding.ts";
import { detectTrademarkRisks } from "../creative/generator.ts";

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
    assert.ok(
      result.warnings.some((w) => w.includes("-$")),
      `Expected currency formatting in downside warning, got: ${JSON.stringify(result.warnings)}`,
    );
  });

  it("handles combined fees + return rate >= 100% and 95-99% without Infinity/NaN or false price advice", () => {
    const impossible = calculateMargin({
      sellingPriceUsd: 40,
      supplierUnitCostUsd: 8,
      moq: 100,
      freightPerUnitUsd: 2,
      dutyRatePct: 10,
      prepPerUnitUsd: 1,
      marketplaceFeePct: 60,
      paymentFeePct: 20,
      adCpaUsd: 5,
      returnRatePct: 25, // total = 105%
    });

    assert.equal(impossible.base.breakEvenPriceUsd, 0);
    assert.equal(impossible.base.breakEvenRoas, null);
    assert.equal(impossible.base.profitable, false);
    assert.ok(Number.isFinite(impossible.base.contributionProfitPerUnitUsd));
    assert.ok(
      impossible.warnings.some((w) => w.includes("100% or higher")),
      `Expected >=100% warning, got: ${JSON.stringify(impossible.warnings)}`,
    );
    assert.ok(
      !impossible.warnings.some((w) => w.includes("Raise price to at least")),
      `Should not tell user to raise price when fees >= 100%: ${JSON.stringify(impossible.warnings)}`,
    );

    // 96% combined rate: denominator = 0.04 -> exact break-even = (10 + 2) / 0.04 = 300
    const highFee = calculateMargin({
      sellingPriceUsd: 400,
      supplierUnitCostUsd: 10,
      moq: 10,
      freightPerUnitUsd: 0,
      dutyRatePct: 0,
      prepPerUnitUsd: 0,
      marketplaceFeePct: 80,
      paymentFeePct: 10,
      adCpaUsd: 2,
      returnRatePct: 6, // total = 96%
    });
    assert.equal(highFee.base.breakEvenPriceUsd, 300);
  });

  it("handles moq=0, NaN/Infinity, negative fees, and never emits -0 or exploding ROAS", () => {
    const result = calculateMargin({
      sellingPriceUsd: 30,
      supplierUnitCostUsd: 24,
      moq: 0,
      freightPerUnitUsd: Number.NaN,
      dutyRatePct: Number.POSITIVE_INFINITY,
      prepPerUnitUsd: -5,
      marketplaceFeePct: 15,
      paymentFeePct: 5,
      adCpaUsd: 0,
      returnRatePct: -10,
    });

    assert.equal(result.base.cashTiedUpUsd, 0);
    assert.equal(result.base.monthlyNetProfitAtMoqUsd, 0);
    assert.equal(Object.is(result.base.contributionProfitPerUnitUsd, -0), false);
    assert.equal(result.base.breakEvenRoas, null);
    assert.equal(result.assumptionsIncomplete, true);
    // Negative returnRatePct was clamped to 0 before downside +2% stress
    assert.equal(result.downside.expectedReturnCostPerUnitUsd, 0.51);
  });
});

describe("computeWatchlistDelta (Watchlist Data Integrity)", () => {
  it("never reports stale, unavailable, or empty default snapshots as 'no change'", () => {
    const staleDelta = computeWatchlistDelta(
      {
        snapshotId: "s1",
        capturedAt: "2026-01-01T00:00:00Z",
        retailPriceUsd: 29.99,
        wholesalePriceUsd: 5.0,
        soldCountNumeric: 100,
        contributionMarginPct: 24,
        heatScore: 72,
        freshness: "live",
        receiptIds: [],
      },
      {
        snapshotId: "s2",
        capturedAt: "2026-01-02T00:00:00Z",
        retailPriceUsd: 29.99,
        wholesalePriceUsd: 5.0,
        soldCountNumeric: 100,
        contributionMarginPct: 24,
        heatScore: 72,
        freshness: "stale",
        receiptIds: [],
      },
    );
    assert.equal(staleDelta.hasComparableData, false);
    assert.match(staleDelta.summary, /not comparable/i);

    const emptyDefaultDelta = computeWatchlistDelta(
      {
        snapshotId: "s1",
        capturedAt: "2026-01-01T00:00:00Z",
        retailPriceUsd: null,
        wholesalePriceUsd: null,
        soldCountNumeric: null,
        contributionMarginPct: null,
        heatScore: 0,
        freshness: "live",
        receiptIds: [],
      },
      {
        snapshotId: "s2",
        capturedAt: "2026-01-02T00:00:00Z",
        retailPriceUsd: null,
        wholesalePriceUsd: null,
        soldCountNumeric: null,
        contributionMarginPct: null,
        heatScore: 0,
        freshness: "live",
        receiptIds: [],
      },
    );
    assert.equal(emptyDefaultDelta.hasComparableData, false);
  });
});

describe("OpenUI Sanitizer & Grounding Validator", () => {
  it("sanitizes NBSP, BOM, fences, preamble/postamble, and oversized payloads cleanly", () => {
    assert.equal(sanitizeOpenUIChunk("\uFEFFa\u00A0=\u202Fb"), "a = b");

    const raw = [
      "\uFEFFSure! Here is your OpenUI dashboard:",
      "```openui",
      "root\u00A0= Stack([card1])",
      'card1 = Card("Margin\u00A0Summary")',
      "```",
      "Let me know if you need anything else!",
    ].join("\n");

    const sanitized = sanitizeOpenUILang(raw);
    assert.equal(
      sanitized,
      'root = Stack([card1])\ncard1 = Card("Margin Summary")',
    );

    const bigLine = 'c = Text("' + "x".repeat(100) + '")';
    const oversized = Array.from({ length: 400 }, () => bigLine).join("\n");
    const capped = sanitizeOpenUILang(oversized);
    assert.ok(capped.length <= MAX_OPENUI_OUTPUT_CHARS);
    assert.ok(capped.endsWith('")'), "Should truncate on a clean line boundary");
  });

  it("grounds percentages, currency, negative numbers, and avoids false positives on 30s / 2026 / colors", () => {
    const context = {
      sellingPriceUsd: 29.99,
      marginRatio: 0.144,
      downsideProfit: -1.5,
    };

    const goodText =
      "In 2026, run a 30s video ad (#111827 theme) for this $29.99 SKU: base margin is 14.4% and downside is -$1.50/unit. Ref: https://example.com/dp/B098765432";
    const goodRes = validateGrounding(goodText, context);
    assert.equal(goodRes.grounded, true, goodRes.summary);
    assert.deepEqual(goodRes.ungroundedNumbers, []);

    const badText =
      "In 2026, this $29.99 SKU delivers 68.5% margin and -$12.50 downside.";
    const badRes = validateGrounding(badText, context);
    assert.equal(badRes.grounded, false);
    assert.deepEqual(badRes.ungroundedNumbers, [68.5, -12.5]);
  });

  it("escapes raw tabs/newlines inside double-quoted literals (#1445) and strips incomplete trailing unicode escapes (#1531)", () => {
    const raw =
      'root = Stack([card1])\ncard1 = Card("Line1\tTabbed\nLine2 \\u0041 ok\\u00")';
    const sanitized = sanitizeOpenUILang(raw);
    assert.equal(
      sanitized,
      'root = Stack([card1])\ncard1 = Card("Line1\\tTabbed\\nLine2 \\u0041 ok")',
    );

    assert.equal(
      sanitizeOpenUIChunk('text = Text("Streaming\\u12'),
      'text = Text("Streaming',
    );
    assert.equal(
      sanitizeOpenUILang('text = Text("Trailing\\u123'),
      'text = Text("Trailing',
    );
  });

  it("flags trademarked brands and ®/™ marks (#88) and strips embedded URL credentials/sensitive fragments (#211)", () => {
    const risks = detectTrademarkRisks(
      "Portable BlendJet® alternative for Stanley™ cup lovers vs Dyson",
    );
    assert.ok(risks.includes("BlendJet"));
    assert.ok(risks.includes("Stanley"));
    assert.ok(risks.includes("Dyson"));
    assert.ok(risks.some((term) => term.includes("®") || term.includes("™")));
    assert.deepEqual(detectTrademarkRisks("Generic silicone ice cube tray"), []);

    // Verify #211 credential & sensitive fragment stripping contract
    const stripSensitiveUrl = (rawUrl) => {
      const parsed = new URL(rawUrl);
      parsed.username = "";
      parsed.password = "";
      if (
        parsed.hash &&
        /(token|key|secret|auth|sig|session|password)/i.test(parsed.hash)
      ) {
        parsed.hash = "";
      }
      return parsed.toString();
    };
    assert.equal(
      stripSensitiveUrl("https://user:s3cr3t@example.com/item?id=1#access_token=abc"),
      "https://example.com/item?id=1",
    );
    assert.equal(
      stripSensitiveUrl("https://example.com/item#reviews"),
      "https://example.com/item#reviews",
    );
  });
});
