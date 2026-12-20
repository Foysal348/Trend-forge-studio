"use client";
import { calculateMargin } from "@/lib/margin/engine";
import { sumSettledReceipts } from "@/lib/monid/receipt-totals.mjs";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookmarkCheck,
  FileSearch,
  Flame,
  Radar,
  Receipt,
  RefreshCw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from "lucide-react";
import { RunProgress } from "@/components/radar/RunProgress";
import { HeatScore } from "@/components/radar/HeatScore";
import { SourceCard } from "@/components/radar/SourceCard";
import { LiveOrchestrationGraph } from "@/components/radar/LiveOrchestrationGraph";
import { AnimatedDecisionPipeline } from "@/components/radar/AnimatedDecisionPipeline";
import { ArbitrageTable } from "@/components/arbitrage/ArbitrageTable";
import { MarginSliders } from "@/components/margin/MarginSliders";
import { WatchlistPanel } from "@/components/watchlist/WatchlistPanel";
import { CreativeCard } from "@/components/creative/CreativeCard";
import { CostReceipt } from "@/components/telemetry/CostReceipt";
import { EvidencePanel } from "@/components/telemetry/EvidencePanel";
import { OpenUIStrategist } from "@/components/strategist/OpenUIStrategist";
import { OpenUICommandDrawer } from "@/components/strategist/OpenUICommandDrawer";
import { AmbientBackgroundCanvas } from "@/components/ui/AmbientBackgroundCanvas";
import { ForgeIgnition } from "@/components/ui/ForgeIgnition";
import { PeekingMascot } from "@/components/ui/PeekingMascot";
import { RevenueWaveCanvas } from "@/components/ui/RevenueWaveCanvas";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import {
  CreativeSkeleton,
  RadarSkeleton,
  SimulatorSkeleton,
  TableSkeleton,
} from "@/components/ui/Skeletons";
import {
  ErrorBoundary,
  HostErrorBanner,
} from "@/components/ui/ErrorBoundary";
import type {
  ArbitrageRow,
  CreativeModality,
  CreativePack,
  MarginInput,
  MarginOutput,
  MonidPreflightItem,
  MonidReceipt,
  NicheScanResult,
  RunStepProgress,
  SourcePlatform,
  WalletBalance,
  WatchlistItem,
} from "@/types/trendforge";

import { computeHeatScore, matchListingsForArbitrage } from "@/lib/matcher/identity-matcher";

type WorkspaceTab =
  | "radar"
  | "arbitrage"
  | "margin"
  | "creative"
  | "watchlist"
  | "strategist";

const PERSISTED_STATE_KEY = "trendforge_persisted_state_v1";

const SUGGESTED_NICHES = [
  "portable blender",
  "mini thermal printer",
  "ice facial roller",
  "posture corrector",
];

const DEFAULT_MARGIN_INPUT: MarginInput = {
  skuId: "demo-sku",
  skuTitle: "Portable Blender (USB-C, 6-Blade)",
  sellingPriceUsd: 29.99,
  supplierUnitCostUsd: 6.2,
  moq: 50,
  freightPerUnitUsd: 3.1,
  dutyRatePct: 7.5,
  prepPerUnitUsd: 1.25,
  marketplaceFeePct: 15,
  paymentFeePct: 2.9,
  adCpaUsd: 7.5,
  returnRatePct: 6,
  origins: {
    sellingPriceUsd: "observed",
    supplierUnitCostUsd: "observed",
    moq: "observed",
    freightPerUnitUsd: "user_assumption",
    dutyRatePct: "estimated",
    prepPerUnitUsd: "user_assumption",
    marketplaceFeePct: "estimated",
    paymentFeePct: "estimated",
    adCpaUsd: "user_assumption",
    returnRatePct: "estimated",
  },
};

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of items) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

function mergeScanWaves(
  fastWave: NicheScanResult,
  amazonWave: NicheScanResult
): NicheScanResult {
  const listings = dedupeById([...fastWave.listings, ...amazonWave.listings]);
  const receipts = dedupeById([...fastWave.receipts, ...amazonWave.receipts]);
  const evidence = dedupeById([...fastWave.evidence, ...amazonWave.evidence]);
  const { arbitrageRows, needsReviewRows } = matchListingsForArbitrage(listings);
  const totalEstimatedCostUsd = Number(
    receipts
      .reduce(
        (sum, r) => sum + (Number.isFinite(r.estimatedCostUsd) ? r.estimatedCostUsd : 0),
        0
      )
      .toFixed(6)
  );
  const totalActualCostUsd = sumSettledReceipts(receipts);

  const sources = { ...fastWave.sources, amazon: amazonWave.sources.amazon };
  const states = Object.values(sources).map((source) => source.freshness);
  const freshness = states.includes("live") ? "live" : states.includes("cached") ? "cached" : states.includes("stale") ? "stale" : "unavailable";
  const heatScore = computeHeatScore(listings, arbitrageRows, fastWave.redditDiscussions, fastWave.painThemes, freshness, amazonWave.capturedAt || fastWave.capturedAt);

  return {
    ...fastWave,
    maxCostUsd: fastWave.maxCostUsd + amazonWave.maxCostUsd,
    capturedAt: amazonWave.capturedAt || fastWave.capturedAt,
    sources: {
      ...fastWave.sources,
      amazon: amazonWave.sources.amazon,
    },
    listings,
    arbitrageRows,
    needsReviewRows,
    receipts,
    evidence,
    totalEstimatedCostUsd,
    totalActualCostUsd,
    budgetBlocked: fastWave.budgetBlocked || amazonWave.budgetBlocked,
    heatScore,
  };
}

export default function TrendForgeWorkspace({workspaceId="local",isDemo=false}:{workspaceId?:string;isDemo?:boolean}) {
  const storageKey=workspaceId==="local"?PERSISTED_STATE_KEY:`${PERSISTED_STATE_KEY}:${workspaceId}`;
  const [niche, setNiche] = useState("");
  const [maxCostUsd, setMaxCostUsd] = useState(0.25);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("radar");

  const [preflight, setPreflight] = useState<MonidPreflightItem[]>([]);
  const [preflightLoading, setPreflightLoading] = useState(false);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanElapsedMs, setScanElapsedMs] = useState<number>(0);
  const [steps, setSteps] = useState<RunStepProgress[]>([]);

  const [scan, setScan] = useState<NicheScanResult | null>(null);
  const [selectedSku, setSelectedSku] = useState<ArbitrageRow | null>(null);
  const [marginInput, setMarginInput] = useState<MarginInput>(DEFAULT_MARGIN_INPUT);
  const [marginOutput, setMarginOutput] = useState<MarginOutput | null>(() =>
    calculateMargin(DEFAULT_MARGIN_INPUT)
  );

  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [refreshingWatchId, setRefreshingWatchId] = useState<string | null>(null);

  const [creativePack, setCreativePack] = useState<CreativePack | null>(null);
  const [restoredCreativeFromCache, setRestoredCreativeFromCache] =
    useState<boolean>(false);
  const [persistedReceipts, setPersistedReceipts] = useState<MonidReceipt[]>([]);
  const [llmUsage, setLlmUsage] = useState<{
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  } | null>(null);
  const [loadingModality, setLoadingModality] = useState<CreativeModality | null>(null);

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [commandDrawerOpen, setCommandDrawerOpen] = useState(false);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerAccount, setOwnerAccount] = useState("owner");
  const [ownerPasscode, setOwnerPasscode] = useState("");
  const [ownerAuthError, setOwnerAuthError] = useState<string | null>(null);
  const [ownerAuthBusy, setOwnerAuthBusy] = useState(false);
  const [evidenceFilter, setEvidenceFilter] = useState<SourcePlatform | "all">("all");
  const evidencePanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (evidenceOpen) {
      evidencePanel.current?.focus({ preventScroll: true });
      evidencePanel.current?.scrollIntoView({ block: "start" });
    }
  }, [evidenceOpen, evidenceFilter]);
  const [hostError, setHostError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const scanAbortRef = useRef<AbortController | null>(null);
  const creativeRequestRef = useRef(0);
  const userSelectedSkuRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);
  const [storageHydrated, setStorageHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      scanAbortRef.current?.abort();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadWallet = useCallback(async () => {
    try {
      const res = await fetch("/api/monid/wallet");
      if (res.ok) {
        const data = (await res.json()) as WalletBalance;
        setWallet(data);
      }
    } catch {
      // Wallet ticker degrades gracefully
    }
  }, []);

  const loadWatchlist = useCallback(async () => {
    try {
      const res = await fetch("/api/watchlist");
      if (res.ok) {
        const data = (await res.json()) as { items?: WatchlistItem[] };
        if (Array.isArray(data.items)) {
          setWatchlist(data.items);
        }
      }
    } catch {
      // Watchlist degrades gracefully
    }
  }, []);

  const runPreflight = useCallback(async () => {
    setPreflightLoading(true);
    try {
      const res = await fetch("/api/monid/preflight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeMedia: true }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: MonidPreflightItem[] };
        if (Array.isArray(data.items)) {
          setPreflight(data.items);
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setPreflightLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWallet();
    void loadWatchlist();
    void runPreflight();
    void fetch("/api/ledger").then(async res=>{if(res.ok){const data=await res.json();if(Array.isArray(data.receipts))setPersistedReceipts(previous=>dedupeById([...previous,...data.receipts]));}}).catch(()=>{});
  }, [loadWallet, loadWatchlist, runPreflight]);

  // Restore persisted creativePack + receipts on mount (openui#1542 reload-safety)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          creativePack?: CreativePack | null;
          allReceipts?: MonidReceipt[];
        };
        if (
          parsed.creativePack &&
          typeof parsed.creativePack === "object" &&
          parsed.creativePack.brief
        ) {
          setCreativePack(parsed.creativePack);
          setRestoredCreativeFromCache(true);
        }
        if (Array.isArray(parsed.allReceipts) && parsed.allReceipts.length > 0) {
          setPersistedReceipts(previous=>dedupeById([...parsed.allReceipts!,...previous]));
        }
      }
    } catch {
      // Ignore malformed or unavailable localStorage
    } finally {
      // Hydration is complete before the persistence effect may overwrite stored state.
      queueMicrotask(() => setStorageHydrated(true));
    }
  }, [storageKey]);

  // All receipts across persisted history + scan + creative pack (deduplicated by id)
  const allReceipts: MonidReceipt[] = useMemo(() => {
    const base = scan?.receipts ?? [];
    const creative = creativePack?.receipts ?? [];
    return dedupeById([...persistedReceipts, ...base, ...creative]);
  }, [persistedReceipts, scan, creativePack]);

  // Persist creativePack + allReceipts to localStorage (openui#1542)
  useEffect(() => {
    if (!storageHydrated) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          creativePack,
          allReceipts,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [creativePack, allReceipts, storageHydrated, storageKey]);

  const totalSpentUsd = useMemo(
    () => sumSettledReceipts(allReceipts),
    [allReceipts]
  );

  // Two-stage parallel Monid scan: Fast Wave (TikTok + 1688 + Reddit) + Amazon Wave
  const launchLiveScan = useCallback(
    async (targetNiche?: string, forceRefresh = false) => {
      const query = (targetNiche ?? niche).trim();
      if (!query) return;

      scanAbortRef.current?.abort();
      creativeRequestRef.current++;
      setLoadingModality(null);
      const controller = new AbortController();
      scanAbortRef.current = controller;
      userSelectedSkuRef.current = false;

      setNiche(query);
      setHostError(null);
      setIsScanning(true);
      setCreativePack(null);
      setRestoredCreativeFromCache(false);
      setSelectedSku(null);
      setMarginOutput(null);
      setActiveTab("radar");
      const started = Date.now();
      setScanElapsedMs(0);

      setSteps([
        {
          id: "tiktok_shop",
          source: "tiktok_shop",
          label: "TikTok Shop (scrapecreators)",
          status: "running",
          detail: "Scanning viral demand & sold counts…",
        },
        {
          id: "1688",
          source: "1688",
          label: "1688 Wholesale (mrscraper)",
          status: "running",
          detail: "Fetching factory prices & MOQ…",
        },
        {
          id: "reddit",
          source: "reddit",
          label: "Reddit Buyer Pain (sft free)",
          status: "running",
          detail: "Mining real buyer complaints…",
        },
        {
          id: "amazon",
          source: "amazon",
          label: "Amazon US (dataforseo)",
          status: "running",
          detail: "Running in parallel (~17–57s, fast sources render first)…",
        },
      ]);

      try {
        // Fire BOTH waves in parallel!
        const fastPromise = fetch("/api/monid/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            niche: query,
            region: "US",
            maxCostUsd: maxCostUsd * 0.6,
            forceRefresh,
            sources: ["tiktok_shop", "1688", "reddit"],
          }),
        }).then(async (res) => {
          if (!res.ok) {
            const err = (await res.json().catch(() => ({}))) as {
              error?: { message?: string };
            };
            throw new Error(
              err.error?.message || `Fast scan failed (HTTP ${res.status})`
            );
          }
          return (await res.json()) as NicheScanResult;
        });

        const amazonPromise = fetch("/api/monid/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            niche: query,
            region: "US",
            maxCostUsd: maxCostUsd * 0.4,
            forceRefresh,
            sources: ["amazon"],
          }),
        }).then(async (res) => {
          if (!res.ok) {
            const err = (await res.json().catch(() => ({}))) as {
              error?: { message?: string };
            };
            throw new Error(
              err.error?.message || `Amazon scan failed (HTTP ${res.status})`
            );
          }
          return (await res.json()) as NicheScanResult;
        });

        void amazonPromise.catch(() => {}); // attach rejection handler while wave 1 is pending
        // Wave 1 resolves in ~4-8s (or instant if cached)
        const fastResult = await fastPromise;
        if (scanAbortRef.current !== controller) return;
        setScan(fastResult);
        setPersistedReceipts((previous) => dedupeById([...previous, ...fastResult.receipts]));
        setScanElapsedMs(Date.now() - started);

        // Pre-select best matched SKU if available and user has not manually chosen one
        const firstMatch =
          fastResult.arbitrageRows[0] ?? fastResult.needsReviewRows[0] ?? null;
        if (firstMatch && !userSelectedSkuRef.current) {
          setSelectedSku(firstMatch);
          setMarginInput((prev) => ({
            ...prev,
            skuId: firstMatch.id,
            skuTitle: firstMatch.canonicalTitle,
            sellingPriceUsd: firstMatch.retailUnitPriceUsd ?? 0,
            supplierUnitCostUsd:
              firstMatch.wholesaleUnitPriceUsd ?? 0,
            moq: firstMatch.moq ?? 0,
            origins: {
              ...prev.origins,
              sellingPriceUsd:
                firstMatch.retailUnitPriceUsd !== null ? "observed" : "unknown",
              supplierUnitCostUsd:
                firstMatch.wholesaleUnitPriceUsd !== null ? "observed" : "unknown",
              moq: firstMatch.moq !== null ? "observed" : "unknown",
            },
          }));
        }

        // Update fast step statuses while Amazon finishes
        setSteps((prev) =>
          prev.map((step) => {
            if (step.source === "amazon") return step;
            const s = fastResult.sources[step.source as SourcePlatform];
            const r = fastResult.receipts.find((x) => x.source === step.source);
            if (!s) return step;
            return {
              ...step,
              status:
                s.status === "BLOCKED"
                  ? "blocked"
                  : s.status === "FAILED" || s.status === "PROVIDER_ERROR"
                    ? "error"
                    : s.freshness === "cached"
                      ? "cached"
                      : "done",
              detail: s.error
                ? s.error
                : `${s.count} items · ${s.freshness.toUpperCase()}`,
              elapsedMs: s.elapsedMs,
              costUsd: r?.actualCostUsd,
            };
          })
        );

        // Wave 2 (Amazon) resolves and merges seamlessly
        try {
          const amazonResult = await amazonPromise;
          if (scanAbortRef.current !== controller) return;
          const merged = mergeScanWaves(fastResult, amazonResult);
          setScan(merged);
          setPersistedReceipts((previous) => dedupeById([...previous, ...merged.receipts]));
          setScanElapsedMs(Date.now() - started);

          const bestMerged =
            merged.arbitrageRows[0] ?? merged.needsReviewRows[0] ?? null;
          if (bestMerged && !userSelectedSkuRef.current) {
            setSelectedSku(bestMerged);
            setMarginInput((prev) => ({
              ...prev,
              skuId: bestMerged.id,
              skuTitle: bestMerged.canonicalTitle,
              sellingPriceUsd:
                bestMerged.retailUnitPriceUsd ?? 0,
              supplierUnitCostUsd:
                bestMerged.wholesaleUnitPriceUsd ?? 0,
              moq: bestMerged.moq ?? 0,
              origins: {
                ...prev.origins,
                sellingPriceUsd:
                  bestMerged.retailUnitPriceUsd !== null ? "observed" : "unknown",
                supplierUnitCostUsd:
                  bestMerged.wholesaleUnitPriceUsd !== null ? "observed" : "unknown",
                moq: bestMerged.moq !== null ? "observed" : "unknown",
              },
            }));
          }

          const amzSummary = amazonResult.sources.amazon;
          const amzReceipt = amazonResult.receipts.find(
            (x) => x.source === "amazon"
          );
          setSteps((prev) =>
            prev.map((step) =>
              step.source !== "amazon"
                ? step
                : {
                    ...step,
                    status:
                      amzSummary.status === "BLOCKED"
                        ? "blocked"
                        : amzSummary.status === "FAILED" ||
                            amzSummary.status === "PROVIDER_ERROR"
                          ? "error"
                          : amzSummary.freshness === "cached"
                            ? "cached"
                            : "done",
                    detail: amzSummary.error
                      ? amzSummary.error
                      : `${amzSummary.count} Amazon items · ${amzSummary.freshness.toUpperCase()}`,
                    elapsedMs: amzSummary.elapsedMs,
                    costUsd: amzReceipt?.actualCostUsd,
                  }
            )
          );
        } catch (amzErr) {
          if (
            scanAbortRef.current === controller &&
            (amzErr as Error).name !== "AbortError"
          ) {
            setSteps((prev) =>
              prev.map((step) =>
                step.source !== "amazon"
                  ? step
                  : {
                      ...step,
                      status: "error",
                      detail:
                        amzErr instanceof Error
                          ? amzErr.message
                          : "Amazon source unavailable",
                    }
              )
            );
          }
        }

        if (scanAbortRef.current === controller) {
          void loadWallet();
        }
      } catch (err) {
        if (
          scanAbortRef.current !== controller ||
          (err as Error).name === "AbortError"
        ) {
          return;
        }
        setHostError(
          err instanceof Error
            ? err.message
            : "Live Monid scan failed. Previous valid screen preserved."
        );
      } finally {
        if (scanAbortRef.current === controller) {
          setIsScanning(false);
          setScanElapsedMs(Date.now() - started);
        }
      }
    },
    [niche, maxCostUsd, loadWallet]
  );

  const handleSelectSkuForMargin = useCallback((row: ArbitrageRow) => {
    creativeRequestRef.current++;
    setLoadingModality(null);
    userSelectedSkuRef.current = true;
    setSelectedSku((prev) => {
      if (prev?.id !== row.id) {
        setCreativePack(null);
        setRestoredCreativeFromCache(false);
      }
      return row;
    });
    setMarginInput((prev) => ({
      ...prev,
      skuId: row.id,
      skuTitle: row.canonicalTitle,
      sellingPriceUsd: row.retailUnitPriceUsd ?? 0,
      supplierUnitCostUsd: row.wholesaleUnitPriceUsd ?? 0,
      moq: row.moq ?? 0,
      origins: {
        ...prev.origins,
        sellingPriceUsd:
          row.retailUnitPriceUsd !== null ? "observed" : "unknown",
        supplierUnitCostUsd:
          row.wholesaleUnitPriceUsd !== null ? "observed" : "unknown",
        moq: row.moq !== null ? "observed" : "unknown",
      },
    }));
    setActiveTab("margin");
  }, []);

  const handleAddWatchlist = useCallback(
    async (row: ArbitrageRow) => {
      try {
        const res = await fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            niche: scan?.niche || niche,
            skuId: row.id,
            wholesaleListingId: row.wholesaleListing?.id,
            marginAssumptions: marginInput.skuId===row.id ? marginInput : undefined,
            title: row.canonicalTitle,
            retailPlatform: row.retailPlatform,
            matchStatus: row.matchStatus,
            imageUrl: row.retailListing.imageUrl,
            initialSnapshot: {
              retailPriceUsd: row.retailUnitPriceUsd,
              wholesalePriceUsd: row.wholesaleUnitPriceUsd,
              soldCountNumeric: row.retailListing.soldCountNumeric ?? null,
              contributionMarginPct:
                marginInput.skuId === row.id ? marginOutput?.base.contributionMarginPct ?? null : null,
              heatScore: scan?.heatScore.total ?? 50,
              freshness: row.retailListing.freshness === "live" && row.wholesaleListing?.freshness === "live" ? "live" : row.retailListing.freshness === "unavailable" ? "unavailable" : "cached",
              receiptIds: scan?.receipts.map((r) => r.id) ?? [],
            },
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await loadWatchlist();
        showToast(`Saved "${row.canonicalTitle.slice(0, 36)}…" to Watchlist`);
        return true;
      } catch (err) {
        setHostError(
          err instanceof Error ? err.message : "Failed to save to watchlist."
        );
        return false;
      }
    },
    [scan, niche, marginOutput, marginInput, loadWatchlist, showToast]
  );

  const handleRefreshWatchlist = useCallback(
    async (id: string) => {
      setRefreshingWatchId(id);
      try {
        const res = await fetch(`/api/watchlist/${encodeURIComponent(id)}/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ liveRefresh: true, maxCostUsd }),
        });
        if (!res.ok) throw new Error(`Refresh failed (HTTP ${res.status})`);
        const payload = await res.json() as { receipts?: MonidReceipt[] };
        setPersistedReceipts((previous) => dedupeById([...previous, ...(payload.receipts ?? [])]));
        await loadWatchlist();
        void loadWallet();
        showToast("Watchlist snapshot refreshed with live Monid delta.");
      } catch (err) {
        setHostError(
          err instanceof Error ? err.message : "Watchlist refresh failed."
        );
      } finally {
        setRefreshingWatchId(null);
      }
    },
    [maxCostUsd, loadWatchlist, loadWallet, showToast]
  );

  const handleRemoveWatchlist = useCallback(
    async (id: string) => {
      try {
        await fetch(`/api/watchlist?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        await loadWatchlist();
      } catch {
        // ignore
      }
    },
    [loadWatchlist]
  );

  const handleRecoverCreative = useCallback(async (modality: "image" | "voice" | "video", runId: string) => {
    setLoadingModality(modality);
    try {
      const response = await fetch("/api/creative/recover", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modality, runId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message ?? "Recovery unavailable");
      setCreativePack(previous => previous && previous[modality]?.runId === runId ? { ...previous, [modality]: data.asset, receipts: dedupeById([...previous.receipts, data.receipt]) } : previous);
      setPersistedReceipts(previous => dedupeById([...previous, data.receipt]));
      showToast("Existing provider output recovered without a new paid run.");
    } catch (error) { setHostError(error instanceof Error ? error.message : "Media recovery failed"); }
    finally { setLoadingModality(null); }
  }, [showToast]);

  const handleGenerateCreative = useCallback(
    async (modalities: CreativeModality[], confirmedPaid: boolean) => {
      const requestId = ++creativeRequestRef.current;
      const targetModality = modalities[modalities.length - 1] ?? "brief";
      setLoadingModality(targetModality);
      setHostError(null);
      try {
        const res = await fetch("/api/creative/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            skuId: selectedSku?.id || marginInput.skuId || "active-sku",
            skuTitle:
              selectedSku?.canonicalTitle ||
              marginInput.skuTitle ||
              scan?.niche ||
              niche.trim() ||
              "Portable Blender (USB-C, 6-Blade)",
            niche:
              scan?.niche ||
              niche.trim() ||
              selectedSku?.canonicalTitle ||
              marginInput.skuTitle ||
              "portable blender",
            marginPct: marginOutput?.base.contributionMarginPct ?? null,
            painThemes: scan?.painThemes ?? [],
            evidenceIds: scan?.evidence.slice(0, 6).map((e) => e.id) ?? [],
            modalities,
            maxCostUsd,
            confirmedPaid,
          }),
        });

        const data = (await res.json()) as CreativePack & {
          error?: { message?: string };
        };
        if (!res.ok) {
          throw new Error(
            data.error?.message || `Creative API failed (HTTP ${res.status})`
          );
        }

        setPersistedReceipts((previous) => dedupeById([...previous, ...(data.receipts ?? [])]));
        if (requestId !== creativeRequestRef.current) return;
        setCreativePack((prev) => {
          if (!prev || prev.skuId !== data.skuId) return data;
          return {
            ...data,
            image: data.image ?? prev.image,
            voice: data.voice ?? prev.voice,
            video: data.video ?? prev.video,
            receipts: [...prev.receipts, ...(data.receipts ?? [])],
          };
        });
        setRestoredCreativeFromCache(false);
        void loadWallet();
        showToast("Creative asset pipeline updated.");
      } catch (err) {
        setHostError(
          err instanceof Error
            ? err.message
            : "Creative Studio generation failed."
        );
      } finally {
        if (requestId === creativeRequestRef.current) setLoadingModality(null);
      }
    },
    [selectedSku, marginInput, scan, niche, marginOutput, maxCostUsd, loadWallet, showToast]
  );

  const activeSkuTitle =
    selectedSku?.canonicalTitle || marginInput.skuTitle || scan?.niche || niche;

  return (
    <ErrorBoundary>
      <div className="tf-app" style={{ position: "relative" }}>
        <AmbientBackgroundCanvas />
        <ForgeIgnition />
        <PeekingMascot />
        {/* FULL-BLEED STICKY COMMAND HEADER */}
        <header className="tf-header">
          <div className="tf-header-wrap">
          <div className="tf-header-inner">
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  background: "linear-gradient(135deg, #ff6b2c, #f43f5e)",
                  display: "grid",
                  placeItems: "center",
                  color: "#ffffff",
                  boxShadow: "0 0 26px rgba(255,107,44,0.42)",
                }}
                aria-hidden="true"
              >
                <Flame size={20} strokeWidth={2.4} />
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <h1 style={{ fontSize: "1.1rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
                    TrendForge Studio
                  </h1>
                  <span className="tf-badge" style={{ background: "rgba(255,107,44,0.14)", color: "var(--tf-accent, #ff6b2c)", border: "1px solid rgba(255,107,44,0.35)", fontSize: "0.7rem" }}>
                    OpenUI × Monid
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
              {isDemo && (
                <span
                  className="tf-badge"
                  style={{
                    background: "rgba(16,185,129,0.14)",
                    color: "#6ee7b7",
                    border: "1px solid rgba(16,185,129,0.35)",
                    fontSize: "0.72rem",
                  }}
                >
                  Live Sandbox · $0.50 cap
                </span>
              )}
              {workspaceId!=="local"&&(isDemo ? (
                <button className="tf-btn-ghost" type="button" onClick={()=>{setOwnerAuthError(null);setOwnerModalOpen(true);}}>
                  Owner Unlock
                </button>
              ) : (
                <button className="tf-btn-ghost" type="button" onClick={async()=>{const res=await fetch("/api/session",{method:"DELETE"});if(res.ok)window.location.reload();}}>
                  Sign out
                </button>
              ))}
              <button
                type="button"
                className="tf-btn-ghost"
                onClick={() => setCommandDrawerOpen(true)}
                style={{
                  borderColor: "rgba(255,107,44,0.42)",
                  background: "rgba(255,107,44,0.1)",
                  color: "#ffd6c4",
                }}
              >
                <Sparkles size={14} color="#ff6b2c" />
                Ask OpenUI
                <kbd
                  style={{
                    padding: "1px 5px",
                    borderRadius: "5px",
                    background: "rgba(9,11,16,0.5)",
                    border: "1px solid rgba(255,255,255,0.16)",
                    fontSize: "0.66rem",
                    fontFamily: "var(--tf-font-mono)",
                  }}
                >
                  Ctrl K
                </kbd>
              </button>
              <button
                type="button"
                className="tf-btn-ghost"
                onClick={() => setEvidenceOpen((v) => !v)}
              >
                <FileSearch size={14} />
                Evidence ({scan?.evidence.length ?? 0})
              </button>
              <button
                type="button"
                className="tf-btn-ghost"
                onClick={() => setReceiptOpen((v) => !v)}
                style={{
                  borderColor: scan?.budgetBlocked
                    ? "var(--tf-red, #f43f5e)"
                    : "rgba(6,182,212,0.35)",
                }}
              >
                <Receipt size={14} color="#06b6d4" />
                Monid Receipts ·{" "}
                <AnimatedNumber
                  value={totalSpentUsd}
                  formatter={(v) => `$${v.toFixed(4)}`}
                  className="tf-num"
                />
                {wallet?.balanceUsd !== null && wallet?.balanceUsd !== undefined ? (
                  <span className="tf-num" style={{ marginLeft: "0.35rem", color: wallet.lowBalance ? "var(--tf-amber, #f59e0b)" : "var(--tf-green, #10b981)" }}>
                    · Wallet{" "}
                    <AnimatedNumber
                      value={wallet.balanceUsd}
                      formatter={(v) => `$${v.toFixed(2)}`}
                    />
                  </span>
                ) : null}
              </button>
            </div>
          </div>

          {/* SEARCH + RUN CAP BAR */}
          <div className="tf-search-bar">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void launchLiveScan(niche, false);
              }}
              style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", alignItems: "center", width: "100%" }}
            >
              <input
                type="text"
                className="tf-input"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                  placeholder="Product niche, e.g. portable blender"
                aria-label="Product niche"
                style={{ flex: "1 1 260px" }}
              />

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.45rem 0.75rem",
                  borderRadius: 10,
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid var(--tf-border, rgba(255,255,255,0.08))",
                  fontSize: "0.8rem",
                }}
              >
                <span style={{ color: "var(--tf-muted, #94a3b8)" }}>Run Cap</span>
                <input
                  type="range"
                  min={0.05}
                  max={1.0}
                  step={0.05}
                  value={maxCostUsd}
                  onChange={(e) => setMaxCostUsd(Number(e.target.value))}
                  aria-label="Monid max cost cap in USD"
                  style={{ width: 90 }}
                />
                <span className="tf-num" style={{ fontWeight: 700, color: "var(--tf-cyan, #06b6d4)", minWidth: 42 }}>
                  ${maxCostUsd.toFixed(2)}
                </span>
              </label>

              <button
                type="submit"
                className="tf-btn-primary"
                disabled={isScanning || !niche.trim()}
              >
                {isScanning ? "Scanning Live…" : "Launch Live Scan"}
              </button>

              {scan ? (
                <button
                  type="button"
                  className="tf-btn-ghost"
                  disabled={isScanning || !(niche.trim() || scan.niche)}
                  onClick={() => void launchLiveScan(niche.trim() || scan.niche, true)}
                  title="Bypass cache and re-run live Monid calls"
                >
                  Refresh live
                </button>
              ) : null}
            </form>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", width: "100%" }}>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ fontSize: "0.74rem", color: "var(--tf-muted, #94a3b8)" }}>Try:</span>
                {SUGGESTED_NICHES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="tf-chip"
                    disabled={isScanning}
                    onClick={() => void launchLiveScan(item, false)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {preflight.length > 0 ? (
                <div style={{ fontSize: "0.74rem", color: "var(--tf-muted, #94a3b8)", display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
                  <span>
                    4 sources · est.{" "}
                    <strong className="tf-num" style={{ color: "var(--tf-text, #f1f5f9)" }}>
                      $
                      {preflight
                        .filter((p) =>
                          ["tiktok_shop", "amazon", "1688", "reddit"].includes(
                            p.source
                          )
                        )
                        .reduce((s, p) => s + p.estimatedCostUsd, 0)
                        .toFixed(4)}
                    </strong>
                  </span>
                </div>
              ) : preflightLoading ? (
                <span style={{ fontSize: "0.74rem", color: "var(--tf-muted, #94a3b8)" }}>
                  Inspecting live Monid catalog…
                </span>
              ) : null}
            </div>
          </div>

          {/* 6-TAB WORKSPACE NAV */}
          <nav className="tf-tabs" aria-label="TrendForge screens">
            {(
              [
                { id: "radar", label: "Opportunity Radar", icon: <Radar size={14} />, badge: scan ? `${scan.heatScore.total}/100` : undefined },
                {
                  id: "arbitrage",
                  label: "Match & Arbitrage",
                  icon: <Scale size={14} />,
                  badge: scan
                    ? `${scan.arbitrageRows.length} ok · ${scan.needsReviewRows.length} review`
                    : undefined,
                },
                {
                  id: "margin",
                  label: "Margin Simulator",
                  icon: <SlidersHorizontal size={14} />,
                  badge: "0 LLM",
                },
                {
                  id: "creative",
                  label: "Creative Studio",
                  icon: <Sparkles size={14} />,
                  badge: creativePack ? "Ready" : undefined,
                },
                {
                  id: "watchlist",
                  label: "Watchlist & Diff",
                  icon: <BookmarkCheck size={14} />,
                  badge: watchlist.length > 0 ? String(watchlist.length) : undefined,
                },
                {
                  id: "strategist",
                  label: "OpenUI Renderer",
                  icon: <Terminal size={14} />,
                  badge: "Live Lang",
                },
              ] as Array<{ id: WorkspaceTab; label: string; icon: React.ReactNode; badge?: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tf-tab ${activeTab === tab.id ? "tf-tab-active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge ? <span className="tf-tab-badge">{tab.badge}</span> : null}
              </button>
            ))}
          </nav>
          </div>
        </header>

        {/* ALWAYS-VISIBLE COST RECEIPT STRIP / DRAWER */}
        <main className="tf-shell">
        <div className="tf-main">
          <CostReceipt
            receipts={allReceipts}
            preflight={preflight}
            wallet={wallet}
            maxCostUsd={maxCostUsd}
            scanSettledUsd={scan?.totalActualCostUsd ?? 0}
            budgetBlocked={scan?.budgetBlocked}
            llmUsage={llmUsage}
            isOpen={receiptOpen}
            onToggle={() => setReceiptOpen((v) => !v)}
          />

          {hostError ? (
            <HostErrorBanner
              error={hostError}
              hasCachedData={Boolean(scan || niche.trim())}
              onRetry={() =>
                void launchLiveScan(
                  niche.trim() || scan?.niche || "portable blender",
                  true
                )
              }
              onUseCached={() =>
                void launchLiveScan(
                  niche.trim() || scan?.niche || "portable blender",
                  false
                )
              }
              onDismiss={() => setHostError(null)}
            />
          ) : null}

          {toast ? (
            <div
              role="status"
              style={{
                padding: "0.65rem 1rem",
                borderRadius: 10,
                background: "rgba(16,185,129,0.14)",
                border: "1px solid rgba(16,185,129,0.4)",
                color: "#6ee7b7",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              {toast}
            </div>
          ) : null}

          {/* LIVE STEP PROGRESS + DECISION PIPELINE */}
          {(isScanning || steps.length > 0) && activeTab === "radar" ? (
            <details className="tf-fold tf-run-log" key={isScanning ? "running" : "settled"} open={isScanning || !scan}>
              <summary>
                {isScanning ? "Scanning…" : "Scan details"} · {steps.filter(s => s.status === "done" || s.status === "cached").length}/{steps.length} sources ready
                {steps.some(s => s.status === "blocked" || s.status === "error") && <strong className="tf-badge tf-badge--amber">Partial results</strong>}
              </summary>
              <RunProgress
                steps={steps}
                totalElapsedMs={scanElapsedMs}
                maxCostUsd={maxCostUsd}
                spentUsd={scan?.totalActualCostUsd ?? 0}
                isRunning={isScanning}
              />
              <AnimatedDecisionPipeline
                steps={steps}
                receipts={allReceipts}
                isRunning={isScanning}
              />
            </details>
          ) : null}

          {/* ACTIVE TAB CONTENT WITH SMOOTH REVEAL (openui#751) */}
          <div key={activeTab} className="tf-reveal">
          {/* SCREEN 1: OPPORTUNITY RADAR */}
          {activeTab === "radar" ? (
            <div className="tf-stack">
            {!scan && isScanning ? (
              <RadarSkeleton />
            ) : !scan ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <section
                  className="tf-card tf-hero-empty"
                  style={{ position: "relative", overflow: "hidden", padding: "30px 28px" }}
                >
                  <RevenueWaveCanvas />
                  <div style={{ position: "relative", zIndex: 2, maxWidth: 920, margin: "0 auto", textAlign: "center", display: "flex", flexDirection: "column", gap: "1rem", alignItems: "center" }}>
                    <h2 style={{ fontSize: "2.25rem", fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.1, color: "#ffffff" }}>
                      Type a niche. See the money.
                    </h2>
                    <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
                      <button
                        type="button"
                        className="tf-btn-primary"
                        onClick={() => void launchLiveScan("portable blender", false)}
                        style={{ padding: "0.8rem 1.65rem", fontSize: "0.95rem" }}
                      >
                        <RefreshCw size={15} />
                        Scan &ldquo;portable blender&rdquo; · ~$0.006
                      </button>
                      <button
                        type="button"
                        className="tf-btn-ghost"
                        onClick={() => setActiveTab("margin")}
                        style={{ padding: "0.8rem 1.3rem", fontSize: "0.9rem" }}
                      >
                        Try margin sliders →
                      </button>
                    </div>
                    <div className="tf-hero-pillars">
                      <SpotlightCard accentBar="cyan" tilt style={{ padding: "0.95rem 1.05rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#f8fafc" }}>
                            4 Live Sources
                          </span>
                          <span className="tf-num" style={{ fontSize: "0.74rem", fontWeight: 700, color: "#06b6d4" }}>
                            ~$0.006
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                          {["TikTok Shop", "Amazon", "1688", "Reddit", "Shopee pending"].map((src) => (
                            <span
                              key={src}
                              style={{
                                padding: "3px 8px",
                                borderRadius: "999px",
                                fontSize: "0.7rem",
                                fontWeight: 600,
                                background: "rgba(6,182,212,0.12)",
                                border: "1px solid rgba(6,182,212,0.28)",
                                color: "#a5f3fc",
                              }}
                            >
                              {src}
                            </span>
                          ))}
                        </div>
                      </SpotlightCard>

                      <SpotlightCard accentBar="emerald" tilt style={{ padding: "0.95rem 1.05rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#f8fafc" }}>
                            Margin example
                          </span>
                          <span className="tf-num" style={{ fontSize: "0.74rem", fontWeight: 700, color: "#10b981" }}>
                            0 Tokens
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                          <span style={{ padding: "3px 8px", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700, background: "rgba(16,185,129,0.14)", color: "#6ee7b7" }}>
                            Base +14.4%
                          </span>
                          <span style={{ color: "#64748b", fontSize: "0.72rem" }}>→</span>
                          <span style={{ padding: "3px 8px", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700, background: "rgba(244,63,94,0.14)", color: "#fda4af" }}>
                            Downside -5.0%
                          </span>
                        </div>
                      </SpotlightCard>

                      <SpotlightCard accentBar="ember" tilt style={{ padding: "0.95rem 1.05rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#f8fafc" }}>
                            Ad Studio + Watchlist
                          </span>
                          <span className="tf-num" style={{ fontSize: "0.74rem", fontWeight: 700, color: "#ff6b2c" }}>
                            1 Wallet
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                          {["MiniMax Image", "ElevenLabs", "HeyGen Video", "Diffs"].map((m) => (
                            <span
                              key={m}
                              style={{
                                padding: "3px 8px",
                                borderRadius: "999px",
                                fontSize: "0.7rem",
                                fontWeight: 600,
                                background: "rgba(255,107,44,0.12)",
                                border: "1px solid rgba(255,107,44,0.3)",
                                color: "#fdba74",
                              }}
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      </SpotlightCard>
                    </div>
                  </div>
                </section>
                <LiveOrchestrationGraph
                  scan={scan}
                  isScanning={isScanning}
                  receipts={allReceipts}
                />
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <HeatScore heatScore={scan.heatScore} niche={scan.niche} />
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.65rem" }}>
                  <span className="tf-badge tf-badge--amber">{scan.needsReviewRows.length} need review</span>
                  <button
                    type="button"
                    className="tf-btn-primary"
                    onClick={() => setActiveTab("arbitrage")}
                  >
                    Open Match &amp; Arbitrage Matrix ({scan.arbitrageRows.length} comparable) →
                  </button>
                </div>
                <OpenUIStrategist
                  key={`radar-openui:${scan.scanId}:${selectedSku?.id ?? "none"}`}
                  scan={scan}
                  marginOutput={marginOutput}
                  selectedSkuTitle={activeSkuTitle}
                  onSaveSelected={selectedSku ? () => handleAddWatchlist(selectedSku) : undefined}
                  onOpenMarginLab={() => setActiveTab("margin")}
                  onOpenCreativeStudio={() => setActiveTab("creative")}
                  onUsageUpdate={setLlmUsage}
                />
                <div className="tf-source-grid">
                  {(["tiktok_shop", "amazon", "1688", "reddit"] as SourcePlatform[]).map(
                    (platform) => (
                      <SourceCard
                        key={platform}
                        platform={platform}
                        summary={scan.sources[platform]}
                        listings={scan.listings.filter((l) => l.platform === platform)}
                        redditDiscussions={
                          platform === "reddit" ? scan.redditDiscussions : undefined
                        }
                        painThemes={
                          platform === "reddit" ? scan.painThemes : undefined
                        }
                        onInspectSource={(p) => {
                          setEvidenceFilter(p);
                          setEvidenceOpen(true);
                        }}
                      />
                    )
                  )}
                </div>
              </div>
            )}
            </div>
          ) : null}

          {/* SCREEN 2: MATCH & ARBITRAGE MATRIX */}
          {activeTab === "arbitrage" ? (
            !scan && isScanning ? (
              <TableSkeleton />
            ) : !scan ? (
              <section className="tf-card" style={{ padding: "2rem", textAlign: "center", color: "var(--tf-muted, #94a3b8)" }}>
                Launch a live niche scan to build the Product Identity &amp; Arbitrage Matrix.
              </section>
            ) : (
              <ArbitrageTable
                arbitrageRows={scan.arbitrageRows}
                needsReviewRows={scan.needsReviewRows}
                selectedSkuId={selectedSku?.id}
                onSelectSku={handleSelectSkuForMargin}
                onAddWatchlist={(row) => void handleAddWatchlist(row)}
                onInspectEvidence={() => setEvidenceOpen(true)}
              />
            )
          ) : null}

          {/* SCREEN 3: ZERO-LLM MARGIN SIMULATOR */}
          {activeTab === "margin" ? (
            isScanning && !marginInput ? (
              <SimulatorSkeleton />
            ) : (
              <MarginSliders
                initialInput={marginInput}
                onMarginChange={(inp, out) => {
                  setMarginInput(inp);
                  setMarginOutput(out);
                }}
                onForgeCreative={(inp, out) => {
                  setMarginInput(inp);
                  setMarginOutput(out);
                  setActiveTab("creative");
                }}
              />
            )
          ) : null}

          {/* SCREEN 4: CREATIVE STUDIO */}
          {activeTab === "creative" ? (
            loadingModality === "brief" && !creativePack ? (
              <CreativeSkeleton />
            ) : (
              <CreativeCard
                skuId={selectedSku?.id || marginInput.skuId || "active-sku"}
                skuTitle={activeSkuTitle}
                niche={scan?.niche || niche}
                marginPct={marginOutput?.base.contributionMarginPct ?? null}
                painThemes={scan?.painThemes ?? []}
                pack={creativePack}
                loadingModality={loadingModality}
                walletBalanceUsd={wallet?.balanceUsd ?? null}
                restoredFromCache={restoredCreativeFromCache}
                onRecover={handleRecoverCreative}
                onGenerate={(modalities, confirmedPaid) =>
                  void handleGenerateCreative(modalities, confirmedPaid)
                }
              />
            )
          ) : null}

          {/* SCREEN 5: WATCHLIST & SNAPSHOT DIFF */}
          {activeTab === "watchlist" ? (
            <WatchlistPanel
              items={watchlist}
              refreshingId={refreshingWatchId}
              onRefreshItem={(id) => void handleRefreshWatchlist(id)}
              onRemoveItem={(id) => void handleRemoveWatchlist(id)}
              onSelectItem={(item) => {
                setNiche(item.niche);
                setActiveTab("radar");
              }}
            />
          ) : null}

          {/* SCREEN 6: OPENUI LIVE RENDERER */}
          {activeTab === "strategist" ? (
            <OpenUIStrategist
                key={`${scan?.scanId ?? "empty"}:${selectedSku?.id ?? "none"}`}
              scan={scan}
              marginOutput={marginOutput}
              selectedSkuTitle={activeSkuTitle}
              onSaveSelected={selectedSku ? () => handleAddWatchlist(selectedSku) : undefined}
              onOpenMarginLab={() => setActiveTab("margin")}
              onOpenCreativeStudio={() => setActiveTab("creative")}
              onUsageUpdate={setLlmUsage}
            />
          ) : null}
          </div>

          {/* EVIDENCE PANEL DRAWER */}
          {evidenceOpen ? (
            <div ref={evidencePanel} tabIndex={-1} style={{ scrollMarginTop: "6rem" }}>
              <EvidencePanel
                evidence={scan?.evidence ?? []}
                filterSource={evidenceFilter}
                onFilterChange={setEvidenceFilter}
              />
            </div>
          ) : null}
        </div>
        </main>

        <footer className="tf-footer">
          <div className="tf-footer-inner">
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 7,
                  background: "linear-gradient(135deg, #ff6b2c, #f43f5e)",
                  display: "inline-grid",
                  placeItems: "center",
                  color: "#fff",
                }}
                aria-hidden="true"
              >
                <Flame size={13} strokeWidth={2.4} />
              </span>
              <strong style={{ fontSize: "0.85rem", color: "#f8fafc" }}>
                TrendForge Studio
              </strong>
              <span style={{ fontSize: "0.75rem", color: "#64748b" }}>·</span>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                Burn The Chat · Application Track + Best Use of Monid
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", flexWrap: "wrap", fontSize: "0.78rem" }}>
              <a
                href="https://github.com/Foysal348/Trend-forge-studio"
                target="_blank"
                rel="noopener noreferrer"
                className="tf-footer-link"
              >
                GitHub ↗
              </a>
              <a
                href="https://www.openui.com"
                target="_blank"
                rel="noopener noreferrer"
                className="tf-footer-link"
              >
                OpenUI ↗
              </a>
              <a
                href="https://monid.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="tf-footer-link"
              >
                Monid ↗
              </a>
              <span
                className="tf-badge"
                style={{
                  background: "rgba(16,185,129,0.12)",
                  color: "#6ee7b7",
                  border: "1px solid rgba(16,185,129,0.3)",
                  fontSize: "0.7rem",
                }}
              >
                0-LLM Math · Penny-Audited
              </span>
            </div>
          </div>
        </footer>

        <OpenUICommandDrawer
          key={`drawer:${scan?.scanId ?? "empty"}:${selectedSku?.id ?? "none"}`}
          open={commandDrawerOpen}
          onOpenChange={setCommandDrawerOpen}
          scan={scan}
          marginOutput={marginOutput}
          selectedSkuTitle={activeSkuTitle}
          onSaveSelected={selectedSku ? () => handleAddWatchlist(selectedSku) : undefined}
          onOpenMarginLab={() => {
            setCommandDrawerOpen(false);
            setActiveTab("margin");
          }}
          onOpenCreativeStudio={() => {
            setCommandDrawerOpen(false);
            setActiveTab("creative");
          }}
          onUsageUpdate={setLlmUsage}
        />

        {ownerModalOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Owner Passcode Unlock"
            onClick={() => setOwnerModalOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 120,
              background: "rgba(4, 7, 13, 0.75)",
              backdropFilter: "blur(6px)",
              display: "grid",
              placeItems: "center",
              padding: "1rem",
            }}
          >
            <div
              className="tf-card"
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: 420,
                width: "100%",
                padding: "1.5rem",
                display: "grid",
                gap: "1rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0 }}>Owner Passcode Unlock</h2>
                <button
                  type="button"
                  className="tf-btn-ghost"
                  onClick={() => setOwnerModalOpen(false)}
                  style={{ padding: "4px 10px" }}
                >
                  Close
                </button>
              </div>
              <p style={{ fontSize: "0.82rem", color: "#94a3b8", margin: 0 }}>
                Unlock full Monid wallet limits and paid MiniMax / ElevenLabs / Video generation.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setOwnerAuthBusy(true);
                  setOwnerAuthError(null);
                  try {
                    const res = await fetch("/api/session", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ account: ownerAccount, password: ownerPasscode }),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || "Sign-in failed");
                    window.location.reload();
                  } catch (err) {
                    setOwnerAuthError(err instanceof Error ? err.message : "Sign-in failed");
                    setOwnerAuthBusy(false);
                  }
                }}
                style={{ display: "grid", gap: "0.75rem" }}
              >
                <input
                  className="tf-input"
                  value={ownerAccount}
                  onChange={(e) => setOwnerAccount(e.target.value)}
                  placeholder="Account"
                  autoComplete="username"
                  required
                />
                <input
                  className="tf-input"
                  type="password"
                  value={ownerPasscode}
                  onChange={(e) => setOwnerPasscode(e.target.value)}
                  placeholder="Workspace passcode"
                  autoComplete="current-password"
                  required
                />
                {ownerAuthError ? (
                  <p role="alert" style={{ color: "#fda4af", fontSize: "0.82rem", margin: 0 }}>
                    {ownerAuthError}
                  </p>
                ) : null}
                <button className="tf-btn-primary" disabled={ownerAuthBusy} style={{ justifyContent: "center" }}>
                  {ownerAuthBusy ? "Unlocking…" : "Unlock Owner Workspace"}
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </ErrorBoundary>
  );
}
