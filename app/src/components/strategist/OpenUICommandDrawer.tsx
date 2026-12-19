"use client";

import React, { useEffect, useRef } from "react";
import { Sparkles, X } from "lucide-react";
import {
  OpenUIStrategist,
  type OpenUIStrategistProps,
} from "@/components/strategist/OpenUIStrategist";

export interface OpenUICommandDrawerProps extends OpenUIStrategistProps {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}

/**
 * Slide-over "Ask OpenUI · Ctrl+K" command drawer.
 * Triggered cleanly from the top command header or Ctrl+K — zero bottom-corner overlap.
 */
export function OpenUICommandDrawer({
  open,
  onOpenChange,
  ...strategistProps
}: OpenUICommandDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      closeBtnRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ask OpenUI Command Drawer"
      onClick={() => onOpenChange(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(4, 7, 13, 0.72)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(580px, 100vw)",
          height: "100%",
          overflowY: "auto",
          background: "#0a0f1a",
          borderLeft: "1px solid rgba(255, 255, 255, 0.12)",
          boxShadow: "-16px 0 48px rgba(0, 0, 0, 0.6)",
          padding: "18px 20px 32px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            paddingBottom: "10px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Sparkles size={16} color="#ff6b2c" />
            <strong style={{ fontSize: "0.95rem", color: "#f8fafc" }}>
              Ask OpenUI · Instant Decision Cards
            </strong>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="tf-btn-ghost"
            onClick={() => onOpenChange(false)}
            aria-label="Close Ask OpenUI drawer"
            style={{ padding: "6px 10px" }}
          >
            <X size={15} />
            Esc
          </button>
        </div>

        <OpenUIStrategist {...strategistProps} />
      </div>
    </div>
  );
}

export default OpenUICommandDrawer;
