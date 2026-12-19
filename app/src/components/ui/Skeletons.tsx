"use client";

import React from "react";

const SHIMMER_CSS = `
@keyframes tfSkeletonPulse {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.tf-skeleton-block {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.04) 25%,
    rgba(255, 255, 255, 0.1) 50%,
    rgba(255, 255, 255, 0.04) 75%
  );
  background-size: 200% 100%;
  animation: tfSkeletonPulse 1.5s ease-in-out infinite;
  border-radius: 8px;
}
`;

function SkeletonStyle() {
  return <style>{SHIMMER_CSS}</style>;
}

function SkeletonBlock({
  width = "100%",
  height = "16px",
  borderRadius = "8px",
}: {
  width?: string;
  height?: string;
  borderRadius?: string;
}) {
  return (
    <div
      className="tf-skeleton-block"
      style={{ width, height, borderRadius }}
      aria-hidden="true"
    />
  );
}

export function RadarSkeleton() {
  return (
    <section
      className="tf-card tf-skeleton-radar"
      aria-busy="true"
      aria-label="Loading Opportunity Radar"
      style={{
        background: "var(--tf-card, #111622)",
        border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        borderRadius: "14px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <SkeletonStyle />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
          <SkeletonBlock width="220px" height="22px" />
          <SkeletonBlock width="340px" height="14px" />
        </div>
        <SkeletonBlock width="110px" height="34px" borderRadius="999px" />
      </div>

      {/* Heat gauge + 4 source cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
        }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            style={{
              padding: "14px",
              borderRadius: "12px",
              background: "var(--tf-surface, #161c2c)",
              border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.06))",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <SkeletonBlock width="90px" height="14px" />
              <SkeletonBlock width="52px" height="18px" borderRadius="999px" />
            </div>
            <SkeletonBlock width="65%" height="26px" />
            <SkeletonBlock width="100%" height="12px" />
            <SkeletonBlock width="80%" height="12px" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <section
      className="tf-card tf-skeleton-table"
      aria-busy="true"
      aria-label="Loading Arbitrage Matrix"
      style={{
        background: "var(--tf-card, #111622)",
        border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        borderRadius: "14px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <SkeletonStyle />
      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
        <SkeletonBlock width="210px" height="22px" />
        <SkeletonBlock width="150px" height="28px" borderRadius="999px" />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "2.2fr 1fr 1fr 1fr 0.8fr",
              gap: "12px",
              alignItems: "center",
              padding: "12px",
              borderRadius: "10px",
              background: "var(--tf-surface, #161c2c)",
              border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.06))",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <SkeletonBlock width="85%" height="15px" />
              <SkeletonBlock width="50%" height="11px" />
            </div>
            <SkeletonBlock width="70%" height="16px" />
            <SkeletonBlock width="70%" height="16px" />
            <SkeletonBlock width="80%" height="22px" borderRadius="999px" />
            <SkeletonBlock width="100%" height="30px" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function SimulatorSkeleton() {
  return (
    <section
      className="tf-card tf-skeleton-simulator"
      aria-busy="true"
      aria-label="Loading Margin Simulator"
      style={{
        background: "var(--tf-card, #111622)",
        border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        borderRadius: "14px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <SkeletonStyle />
      <SkeletonBlock width="240px" height="22px" />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              style={{ display: "flex", flexDirection: "column", gap: "6px" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <SkeletonBlock width="120px" height="12px" />
                <SkeletonBlock width="54px" height="12px" />
              </div>
              <SkeletonBlock width="100%" height="10px" borderRadius="999px" />
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            padding: "16px",
            borderRadius: "12px",
            background: "var(--tf-surface, #161c2c)",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "10px",
            }}
          >
            <SkeletonBlock width="100%" height="64px" />
            <SkeletonBlock width="100%" height="64px" />
            <SkeletonBlock width="100%" height="64px" />
          </div>
          <SkeletonBlock width="100%" height="150px" />
        </div>
      </div>
    </section>
  );
}

export function CreativeSkeleton() {
  return (
    <section
      className="tf-card tf-skeleton-creative"
      aria-busy="true"
      aria-label="Loading Creative Studio"
      style={{
        background: "var(--tf-card, #111622)",
        border: "1px solid var(--tf-border, rgba(255, 255, 255, 0.08))",
        borderRadius: "14px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <SkeletonStyle />
      <SkeletonBlock width="100%" height="48px" borderRadius="10px" />
      <div
        style={{
          padding: "16px",
          borderRadius: "12px",
          background: "var(--tf-surface, #161c2c)",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <SkeletonBlock width="180px" height="18px" />
        <SkeletonBlock width="100%" height="14px" />
        <SkeletonBlock width="90%" height="14px" />
        <SkeletonBlock width="70%" height="14px" />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "14px",
        }}
      >
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            style={{
              padding: "14px",
              borderRadius: "12px",
              background: "var(--tf-surface, #161c2c)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <SkeletonBlock width="140px" height="16px" />
            <SkeletonBlock width="100%" height="160px" />
            <SkeletonBlock width="100%" height="34px" />
          </div>
        ))}
      </div>
    </section>
  );
}
