"use client";

import React, { useRef, useState } from "react";

export type SpotlightAccent = "ember" | "emerald" | "cyan" | "amber" | "rose" | "none";

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  spotlightColor?: string;
  tilt?: boolean;
  accentBar?: SpotlightAccent;
}

const ACCENT_BAR_GRADIENTS: Record<Exclude<SpotlightAccent, "none">, string> = {
  ember: "linear-gradient(90deg, #ff6b2c 0%, #f43f5e 55%, #f59e0b 100%)",
  emerald: "linear-gradient(90deg, #10b981 0%, #06b6d4 100%)",
  cyan: "linear-gradient(90deg, #06b6d4 0%, #3b82f6 55%, #8b5cf6 100%)",
  amber: "linear-gradient(90deg, #f59e0b 0%, #ff6b2c 100%)",
  rose: "linear-gradient(90deg, #f43f5e 0%, #ec4899 100%)",
};

const DEFAULT_SPOTLIGHTS: Record<SpotlightAccent, string> = {
  ember: "rgba(255, 107, 44, 0.22)",
  emerald: "rgba(16, 185, 129, 0.20)",
  cyan: "rgba(6, 182, 212, 0.20)",
  amber: "rgba(245, 158, 11, 0.20)",
  rose: "rgba(244, 63, 94, 0.20)",
  none: "rgba(255, 107, 44, 0.16)",
};

/**
 * Raycast/Stripe-inspired dark obsidian cursor-tracking spotlight card with
 * dual-layer hover glow, luminous top accent bar, and optional 3D tilt.
 */
export function SpotlightCard({
  className = "",
  children,
  spotlightColor,
  tilt = false,
  accentBar = "none",
  style,
  ...props
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState({
    x: 50,
    y: 50,
    active: false,
    rx: 0,
    ry: 0,
  });

  const resolvedSpotlight = spotlightColor || DEFAULT_SPOTLIGHTS[accentBar];

  const handleMove = (ev: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;
    const nx = rect.width > 0 ? px / rect.width : 0.5;
    const ny = rect.height > 0 ? py / rect.height : 0.5;
    setCoords({
      x: px,
      y: py,
      active: true,
      rx: tilt ? (0.5 - ny) * 5 : 0,
      ry: tilt ? (nx - 0.5) * 6 : 0,
    });
  };

  const handleLeave = () => {
    setCoords((prev) => ({ ...prev, active: false, rx: 0, ry: 0 }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`tf-spotlight-card ${className}`.trim()}
      style={{
        position: "relative",
        overflow: "hidden",
        borderRadius: "16px",
        border: coords.active
          ? "1px solid rgba(255, 255, 255, 0.20)"
          : "1px solid var(--tf-border, rgba(255, 255, 255, 0.09))",
        background: "rgba(17, 22, 34, 0.86)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        boxShadow: coords.active
          ? "0 16px 38px -12px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 107, 44, 0.14)"
          : "0 4px 20px rgba(0, 0, 0, 0.35)",
        transform:
          tilt && coords.active
            ? `perspective(900px) rotateX(${coords.rx.toFixed(2)}deg) rotateY(${coords.ry.toFixed(2)}deg) translateY(-3px)`
            : coords.active
              ? "translateY(-2px)"
              : "none",
        transition:
          "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease, border-color 220ms ease",
        ...style,
      }}
      {...props}
    >
      {accentBar !== "none" ? (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: "2.5px",
            background: ACCENT_BAR_GRADIENTS[accentBar],
            opacity: coords.active ? 1 : 0.7,
            transition: "opacity 220ms ease",
            pointerEvents: "none",
            zIndex: 2,
          }}
        />
      ) : null}

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: coords.active ? 1 : 0,
          transition: "opacity 220ms ease",
          background: `radial-gradient(200px circle at ${coords.x}px ${coords.y}px, ${resolvedSpotlight}, transparent 65%), radial-gradient(420px circle at ${coords.x}px ${coords.y}px, ${resolvedSpotlight}, transparent 75%)`,
          zIndex: 1,
        }}
      />

      <div style={{ position: "relative", zIndex: 3 }}>{children}</div>
    </div>
  );
}

export default SpotlightCard;
