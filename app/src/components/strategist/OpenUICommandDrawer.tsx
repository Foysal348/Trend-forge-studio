"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";
import {
  OpenUIStrategist,
  type OpenUIStrategistProps,
} from "@/components/strategist/OpenUIStrategist";

export type OpenUICommandDrawerProps = OpenUIStrategistProps;

/**
 * Floating "⚡ Ask OpenUI · Ctrl+K" slide-over command drawer.
 * Lets users invoke the grounded OpenUI Lang renderer from any screen without
 * turning the workspace into a chatbot.
 */
export function OpenUICommandDrawer(props: OpenUICommandDrawerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen((prev) => {
          if (prev) {
            queueMicrotask(() => triggerRef.current?.focus());
          }
          return false;
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      closeBtnRef.current?.focus();
    }
  }, [open]);

  const handleClose = () => {
    setOpen(false);
    queueMicrotask(() => triggerRef.current?.focus());
  };

  return (
    <>
      {/* Sleek bottom-right Ask OpenUI pill */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Ask OpenUI command drawer (Ctrl+K)"
        style={{
          position: "fixed",
          right: "20px",
          bottom: "20px",
          zIndex: 55,
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 15px",
          borderRadius: "999px",
          background:
            "linear-gradient(135deg, rgba(255, 107, 44, 0.96) 0%, rgba(244, 63, 94, 0.96) 100%)",
          color: "#ffffff",
          border: "1px solid rgba(255, 255, 255, 0.22)",
          boxShadow:
            "0 10px 28px rgba(255, 107, 44, 0.38), 0 0 0 1px rgba(6, 182, 212, 0.25)",
          fontSize: "0.82rem",
          fontWeight: 700,
          letterSpacing: "-0.01em",
          cursor: "pointer",
        }}
      >
        <Sparkles size={15} />
        <span>Ask OpenUI</span>
        <kbd
          style={{
            padding: "1px 6px",
            borderRadius: "6px",
            background: "rgba(9, 11, 16, 0.38)",
            border: "1px solid rgba(255, 255, 255, 0.24)",
            fontSize: "0.68rem",
            fontWeight: 600,
            fontFamily: "var(--tf-font-mono)",
          }}
        >
          Ctrl K
        </kbd>
      </button>

      {/* Slide-over Grounded OpenUI Command Drawer */}
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ask OpenUI Command Drawer"
          onClick={handleClose}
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
                onClick={handleClose}
                aria-label="Close Ask OpenUI drawer"
                style={{ padding: "6px 10px" }}
              >
                <X size={15} />
                Esc
              </button>
            </div>

            <OpenUIStrategist {...props} />
          </div>
        </div>
      ) : null}
    </>
  );
}

export default OpenUICommandDrawer;
