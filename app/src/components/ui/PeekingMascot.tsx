"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

type Side = "left" | "right";
type Mood = "peek" | "startled";

const QUIPS = [
  "Burn the chat!",
  "0 LLM sliders!",
  "Check margin!",
  "Watch that pack!",
  "Penny-audited!",
];

/**
 * Playful TrendForge flame mascot ("Forgey") that occasionally peeks from the
 * left or right edge of the viewport and scurries away when hovered or touched.
 * Respects prefers-reduced-motion and never blocks underlying UI.
 */
export function PeekingMascot() {
  const [visible, setVisible] = useState(false);
  const [side, setSide] = useState<Side>("right");
  const [topPct, setTopPct] = useState(58);
  const [mood, setMood] = useState<Mood>("peek");
  const [quip, setQuip] = useState(QUIPS[0]);
  const [reducedMotion, setReducedMotion] = useState(false);

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fleeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
    if (fleeTimerRef.current) clearTimeout(fleeTimerRef.current);
    hideTimerRef.current = null;
    nextTimerRef.current = null;
    fleeTimerRef.current = null;
  }, []);

  const scheduleNextPeek = useCallback((initialDelayMs?: number) => {
    const queue = (delayMs?: number) => {
      if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
      const wait = delayMs ?? 12000 + Math.floor(Math.random() * 10000);
      nextTimerRef.current = setTimeout(() => {
        setSide(Math.random() < 0.5 ? "left" : "right");
        setTopPct(26 + Math.floor(Math.random() * 46));
        setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
        setMood("peek");
        setVisible(true);

        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => {
          setVisible(false);
          queue();
        }, 5500 + Math.floor(Math.random() * 2500));
      }, wait);
    };
    queue(initialDelayMs);
  }, []);

  const runAway = useCallback(() => {
    if (!visible || mood === "startled") return;
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setMood("startled");
    fleeTimerRef.current = setTimeout(() => {
      setVisible(false);
      scheduleNextPeek(10000 + Math.floor(Math.random() * 8000));
    }, 240);
  }, [visible, mood, scheduleNextPeek]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    // First playful peek shortly after load so visitors notice immediately
    scheduleNextPeek(4500);
    return () => clearTimers();
  }, [reducedMotion, scheduleNextPeek, clearTimers]);

  if (reducedMotion) return null;

  const isLeft = side === "left";
  const hiddenTransform = isLeft
    ? "translateX(-115%) rotate(14deg)"
    : "translateX(115%) rotate(-14deg)";
  const shownTransform =
    mood === "startled"
      ? isLeft
        ? "translateX(-28%) rotate(26deg) scale(1.08)"
        : "translateX(28%) rotate(-26deg) scale(1.08)"
      : isLeft
        ? "translateX(-16%) rotate(16deg)"
        : "translateX(16%) rotate(-16deg)";

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: `${topPct}%`,
        [side]: 0,
        zIndex: 60,
        pointerEvents: "none",
        transform: visible ? shownTransform : hiddenTransform,
        transition:
          mood === "startled"
            ? "transform 220ms cubic-bezier(0.36, 0, 0.66, -0.56)"
            : "transform 460ms cubic-bezier(0.22, 1.32, 0.36, 1)",
      }}
    >
      <div
        onMouseEnter={runAway}
        onPointerDown={runAway}
        style={{
          position: "relative",
          pointerEvents: visible ? "auto" : "none",
          cursor: "pointer",
          padding: "4px",
          filter: "drop-shadow(0 8px 18px rgba(255, 107, 44, 0.45))",
          userSelect: "none",
        }}
      >
        {/* Tiny cheeky speech pill */}
        <div
          style={{
            position: "absolute",
            bottom: "100%",
            [isLeft ? "left" : "right"]: "10px",
            marginBottom: "4px",
            padding: "3px 8px",
            borderRadius: "999px",
            background: "rgba(17, 22, 34, 0.94)",
            border: "1px solid rgba(255, 107, 44, 0.55)",
            color: "#ffd6c4",
            fontSize: "10.5px",
            fontWeight: 700,
            whiteSpace: "nowrap",
            opacity: visible ? 1 : 0,
            transform: visible ? "scale(1)" : "scale(0.8)",
            transition: "opacity 220ms ease, transform 220ms ease",
          }}
        >
          {mood === "startled" ? "Eek! 💨" : quip}
        </div>

        {/* Cute custom SVG Ember Mascot ("Forgey") */}
        <svg
          width="68"
          height="74"
          viewBox="0 0 68 74"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="forgeyBody" x1="34" y1="4" x2="34" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="45%" stopColor="#ff6b2c" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
            <linearGradient id="forgeyCore" x1="34" y1="24" x2="34" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          {/* Flame body */}
          <path
            d="M34 4C39 14 49 18 52 29C55 26 57 22 57 22C61 31 61 45 56 54C51 64 43 70 34 70C25 70 17 64 12 54C7 45 8 30 14 21C14 21 16 26 19 28C21 17 29 12 34 4Z"
            fill="url(#forgeyBody)"
            stroke="#fff7ed"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />

          {/* Inner warm glow */}
          <path
            d="M34 22C38 29 46 34 46 46C46 56 41 64 34 64C27 64 22 56 22 46C22 34 30 29 34 22Z"
            fill="url(#forgeyCore)"
          />

          {/* Expressive eyes */}
          {mood === "startled" ? (
            <>
              <circle cx="25" cy="43" r="5.5" fill="#ffffff" />
              <circle cx="43" cy="43" r="5.5" fill="#ffffff" />
              <circle cx="25" cy="43" r="2.2" fill="#0f172a" />
              <circle cx="43" cy="43" r="2.2" fill="#0f172a" />
              {/* Surprised O mouth */}
              <ellipse cx="34" cy="54" rx="4" ry="5" fill="#0f172a" />
            </>
          ) : (
            <>
              <circle cx="25" cy="43" r="4.6" fill="#0f172a" />
              <circle cx="43" cy="43" r="4.6" fill="#0f172a" />
              {/* Sparkle eye highlights */}
              <circle cx="26.6" cy="41.4" r="1.6" fill="#ffffff" />
              <circle cx="44.6" cy="41.4" r="1.6" fill="#ffffff" />
              {/* Rosy cheeks */}
              <ellipse cx="18.5" cy="49" rx="3.4" ry="2" fill="#fda4af" opacity="0.7" />
              <ellipse cx="49.5" cy="49" rx="3.4" ry="2" fill="#fda4af" opacity="0.7" />
              {/* Happy little smile */}
              <path
                d="M29.5 52C31.2 54.6 36.8 54.6 38.5 52"
                stroke="#0f172a"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Tiny hands gripping the edge */}
          <circle cx="12" cy="46" r="4" fill="#ff8c5a" stroke="#fff7ed" strokeOpacity="0.4" strokeWidth="1" />
          <circle cx="56" cy="46" r="4" fill="#ff8c5a" stroke="#fff7ed" strokeOpacity="0.4" strokeWidth="1" />
        </svg>
      </div>
    </div>
  );
}

export default PeekingMascot;
