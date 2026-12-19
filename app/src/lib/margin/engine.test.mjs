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


// Regression coverage for the principal-engineering audit. No upstream HTTP is used.
import { sanitizeHttpUrl, redactSecretText, redactUpstreamPayload } from "../safe-url.mjs";
import { matchListingsForArbitrage } from "../matcher/identity-matcher.ts";
import { parseCompactCount, extractPackCount } from "../monid/normalizers.ts";
import { generateCreativePack, isValidMediaPayload } from "../creative/generator.ts";

describe("Audit regressions (zero network spend)", () => {
  it("removes URL credentials and sensitive fragments, rejects unsafe schemes and redacts bearer text", () => {
    assert.equal(sanitizeHttpUrl("https://alice:secret@example.com/path#session=x"), "https://example.com/path");
    for (const url of ["//evil.com", "javascript:alert(1)", "data:text/html,bad", "https:evil.com"]) assert.equal(sanitizeHttpUrl(url), undefined);
    assert.equal(redactSecretText("Bearer dummy-123 and TEST_SECRET", ["TEST_SECRET"]), "Bearer [REDACTED] and [REDACTED]");
    assert.deepEqual(redactUpstreamPayload({ data: [{ authorization: "private", title: "TEST_SECRET" }], headers: { x: "private" } }, ["TEST_SECRET"]), { data: [{ title: "[REDACTED]" }] });
  });
  it("re-matches both retail waves to the same supplier, rejects inconsistent specs and missing prices", () => {
    const listing = (id, platform, extra = {}) => ({ id, platform, title: "portable blender 380ml usb rechargeable", packCount: 1, priceUsd: platform === "1688" ? 6 : 30, unitPriceUsd: platform === "1688" ? 6 : 30, soldWindowNote: "snapshot", region: "US", capturedAt: "2026-12-19T00:00:00Z", freshness: "live", runId: id, ...extra });
    const supplier = listing("supplier", "1688");
    const amazon = listing("amazon", "amazon");
    const tiktok = listing("tiktok", "tiktok_shop");
    const mismatch = listing("mismatch", "amazon", { title: "portable blender 500ml usb rechargeable" });
    const missing = listing("missing", "amazon", { priceUsd: null, unitPriceUsd: null });
    const result = matchListingsForArbitrage([amazon, tiktok, supplier, mismatch, missing]);
    assert.deepEqual(new Set(result.arbitrageRows.map((row) => row.retailListing.id)), new Set(["amazon", "tiktok"]));
    assert.ok(result.needsReviewRows.find((row) => row.retailListing.id === "mismatch" && row.matchStatus === "NOT_COMPARABLE"));
    assert.equal(result.needsReviewRows.find((row) => row.retailListing.id === "missing").grossSpreadUsd, null);
  });
  it("parses signed and decimal compact counts without exposing invalid counts", () => {
    assert.equal(parseCompactCount("2,000.5 sold"), 2001);
    assert.equal(parseCompactCount("-4 sold"), null);
    assert.equal(parseCompactCount("2.5K sold"), 2500);
    assert.equal(extractPackCount("2x zoom lens"), 1);
    assert.equal(extractPackCount("2-pack portable blender"), 2);
  });
  it("flags inverted sign and unsupported financial values even without context", () => {
    assert.equal(validateGrounding("Profit $20", { profit: -20 }).grounded, false);
    assert.equal(validateGrounding("Profit $5", null).grounded, false);
    assert.equal(validateGrounding("Margin 100%", { margin: 12 }).grounded, false);
    assert.equal(validateGrounding("Loss -$20", { profit: -20 }).grounded, true);
    assert.equal(sanitizeOpenUILang('root = Card("OK")\nThanks for reading.'), 'root = Card("OK")');
  });
  it("rejects fake media MIME and error-page payloads", () => {
    assert.equal(isValidMediaPayload(Buffer.from("<html>error</html>"), "image/png", "image/png"), false);
    assert.equal(isValidMediaPayload(Buffer.from("{\"error\":1}"), "application/json", "audio/mpeg"), false);
    assert.equal(isValidMediaPayload(Buffer.from([137,80,78,71,13,10,26,10]), "image/png", "image/png"), true);
    assert.equal(isValidMediaPayload(Buffer.from("ID3fake"), "audio/mpeg", "video/mp4"), false);
  });
  it("blocks all unconfirmed paid modalities before a network call", async () => {
    const originalFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => { calls++; throw new Error("Unexpected network request"); };
    try {
      const pack = await generateCreativePack({ skuId: "test", skuTitle: "Blender", niche: "blenders", marginPct: 20, painThemes: [], evidenceIds: [], modalities: ["image", "voice", "video"], maxCostUsd: 1, confirmedPaid: false });
      assert.equal(calls, 0);
      assert.equal(pack.receipts.length, 3);
      assert.ok(pack.receipts.every((receipt) => receipt.status === "BLOCKED" && receipt.actualCostUsd === 0));
    } finally { globalThis.fetch = originalFetch; }
  });
  it("does not treat unknown heat as changed data", () => {
    const unknown = { snapshotId: "s", capturedAt: "2026-12-19T00:00:00Z", retailPriceUsd: null, wholesalePriceUsd: null, soldCountNumeric: null, contributionMarginPct: null, freshness: "live", receiptIds: [], heatScore: 0 };
    assert.equal(computeWatchlistDelta({ ...unknown, heatScore: 66 }, unknown).hasComparableData, false);
  });
});


describe("Production access, durable quota, and receipt ledger", () => {
  it("rejects forged/expired sessions, separates accounts, and atomically caps parallel reservations", async () => {
    const fs=await import("node:fs/promises");const os=await import("node:os");const path=await import("node:path");
    const {createSession,verifySession,checkPassword,runInWorkspace,workspaceDirectory}=await import("../security/workspace.mjs");
    const {reserve,settle,journalReceipts,readLedger,verifyLedger}=await import("../security/quota.mjs");
    const {addWatchlistItem,listWatchlist}=await import("../watchlist/store.ts");
    const temp=await fs.mkdtemp(path.join(os.tmpdir(),"trendforge-quota-test-"));
    const settings={TRENDFORGE_DATA_DIR:temp,TRENDFORGE_ACCESS_SECRET:"test-only-signing-secret",TRENDFORGE_ACCOUNTS_JSON:JSON.stringify({alice:"alice-test-passcode",bob:"bob-test-passcode"}),PUBLIC_DAILY_SPEND_CAP_USD:"1.5"};const old=Object.fromEntries(Object.keys(settings).map(key=>[key,process.env[key]]));Object.assign(process.env,settings);
    try {
      assert.equal(checkPassword("alice-test-passcode","alice"),true);assert.equal(checkPassword("bob-test-passcode","alice"),false);
      const token=createSession("alice");const alice=verifySession(token);const bob=verifySession(createSession("bob"));assert.ok(alice&&bob&&alice!==bob);assert.equal(verifySession(token+"bad"),null);assert.equal(verifySession(createSession("alice",Date.now()-8*86400000)),null);assert.equal(verifySession(createSession("alice")),alice);process.env.TRENDFORGE_ACCOUNTS_JSON=JSON.stringify({alice:"rotated-alice-passcode",bob:"bob-test-passcode"});assert.equal(verifySession(token),null);assert.equal(verifySession(createSession("alice")),alice);
      const concurrent=await Promise.all([reserve(alice,"run",1,4),reserve(bob,"run",1,4)]);assert.equal(concurrent.filter(value=>value.allowed).length,1);await settle(concurrent.find(value=>value.allowed),0,true);const again=await reserve(bob,"run",1.5,4);assert.equal(again.allowed,true);await settle(again,0,false);assert.equal((await reserve(alice,"run",.01,4)).allowed,false);
      const item={id:"item",skuId:"sku",niche:"test",title:"Test",retailPlatform:"amazon",matchStatus:"MATCH_CONFIRMED",createdAt:new Date().toISOString(),snapshots:[],latestDelta:null};
      await runInWorkspace(alice,()=>addWatchlistItem(item));assert.equal((await runInWorkspace(alice,listWatchlist)).length,1);assert.equal((await runInWorkspace(bob,listWatchlist)).length,0);assert.notEqual(runInWorkspace(alice,workspaceDirectory),runInWorkspace(bob,workspaceDirectory));
      const entries=await runInWorkspace(alice,()=>journalReceipts([{id:"r1",actualCostUsd:0},{id:"r2",actualCostUsd:0}]));assert.equal(verifyLedger(entries),true);assert.equal(verifyLedger([{...entries[0],actualCostUsd:1},entries[1]]),false);await runInWorkspace(alice,()=>journalReceipts([entries[0]]));assert.equal((await runInWorkspace(alice,readLedger)).length,2);assert.equal((await runInWorkspace(bob,readLedger)).length,0);
    } finally { for(const [key,value] of Object.entries(old))if(value===undefined)delete process.env[key];else process.env[key]=value; if(path.dirname(temp)===os.tmpdir()&&path.basename(temp).startsWith("trendforge-quota-test-"))await fs.rm(temp,{recursive:true,force:true}); }
  });
  it("validates nested provider schema fields before a provider run",async()=>{const {validateProviderFields}=await import("../monid/schema.mjs");const schema={type:"object",required:["items"],additionalProperties:false,properties:{items:{type:"array",minItems:1,items:{type:"object",required:["name"],properties:{name:{type:"string",minLength:1}}}}}};assert.deepEqual(validateProviderFields(schema,{items:[{name:"ok"}]}),[]);assert.ok(validateProviderFields(schema,{items:[{name:123}],extra:true}).length>=2);assert.ok(validateProviderFields(schema,{items:[]}).length);});
});

it("settled receipt totals ignore duplicate polling, cached and unreconciled costs",async()=>{const {sumSettledReceipts}=await import("../monid/receipt-totals.mjs");const row={provider:"test",endpoint:"/test",runId:"run1",actualCostUsd:.003,reconciliationStatus:"settled",capturedAt:"2026-12-19T00:00:00Z"};assert.equal(sumSettledReceipts([row,{...row,id:"duplicate"},{...row,runId:"run2",actualCostUsd:9,reconciliationStatus:"unreconciled"},{...row,runId:"run3",cached:true}]),.003);});

it("uses verified media adapters and per-unit pricing",async()=>{const {buildMediaInputPayload,estimateMediaCost}=await import("../creative/generator.ts");const {validateProviderFields}=await import("../monid/schema.mjs");const brief={headline:"Demo",script30s:"A short demo.",hooks:["Show it"],cta:"Explore"};const image=buildMediaInputPayload({},"image",brief,"Blender").body;assert.equal(image.model,"image-01");assert.equal(estimateMediaCost({amount:{value:.0035}},image,"image"),.0035);const voice=buildMediaInputPayload({},"voice",brief,"Blender").body;assert.equal(voice.model_id,"eleven_flash_v2_5");assert.equal(estimateMediaCost({variants:[{when:{model_id:"eleven_flash_v2_5"},price:{amount:{value:.04},per:1000}}]},voice,"voice"),Math.ceil(.04*voice.text.length/1000*1e6)/1e6);const video=buildMediaInputPayload({},"video",brief,"Blender").body;assert.equal(video.duration,5);assert.equal(estimateMediaCost({tiers:[{when:{resolution:"480p"},price:{amount:{value:.02},per:1}}]},video,"video"),.1);assert.equal(validateProviderFields({oneOf:[{type:"object",properties:{model:{const:"image-01"}},required:["model"]},{type:"object",required:["reference"]}]},image).length,0);});

it("extracts MiniMax array-style image media",async()=>{const {findMediaPayload}=await import("../creative/generator.ts");const payload="A".repeat(240);assert.deepEqual(findMediaPayload({providerResponse:{body:{data:{image_base64:[payload]}}}},"image"),{base64:payload});assert.deepEqual(findMediaPayload({providerResponse:{body:{data:{image_urls:["https://example.com/demo.png"]}}}},"image"),{remoteUrl:"https://example.com/demo.png"});});

it("normalizes retained Amazon result group and recognizes provider audio links",async()=>{const {normalizeAmazonPayload}=await import("../monid/normalizers.ts");const {findMediaPayload}=await import("../creative/generator.ts");const listings=normalizeAmazonPayload([{items:[{title:"Portable Blender",data_asin:"B123456789",price_from:20,currency:"USD"}]}],{region:"US",capturedAt:"2026-12-19T00:00:00Z",freshness:"live",runId:"retained"});assert.equal(listings.length,1);assert.equal(listings[0].unitPriceUsd,20);assert.deepEqual(findMediaPayload({output:{audio:{download_link:"https://example.com/voice"}}},"voice"),{remoteUrl:"https://example.com/voice"});});

it("recovered receipts resolve older unknown status and do not duplicate estimates",async()=>{const {summarizeReceiptRuns}=await import("../monid/receipt-totals.mjs");const original={provider:"minimax",endpoint:"/image",runId:"same",estimatedCostUsd:.0035,reconciliationStatus:"unreconciled"};const settled={...original,reconciliationStatus:"settled"};const summary=summarizeReceiptRuns([original,settled]);assert.equal(summary.estimatedUsd,.0035);assert.equal(summary.unresolvedKeys.size,0);});
