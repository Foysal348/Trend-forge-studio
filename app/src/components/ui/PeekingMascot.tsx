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

        {/* Cute custom SVG Ember Mascot ("Forgey") with head, neck, torso & waving hand */}
        <svg
          width="96"
          height="112"
          viewBox="0 0 96 112"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            transform: isLeft ? "scaleX(1)" : "scaleX(-1)",
            display: "block",
          }}
        >
          <defs>
            <linearGradient id="forgeyFlameHair" x1="42" y1="4" x2="42" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#ff6b2c" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
            <linearGradient id="forgeyHoodie" x1="42" y1="62" x2="42" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="forgeySkin" x1="42" y1="22" x2="42" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff7ed" />
              <stop offset="100%" stopColor="#fed7aa" />
            </linearGradient>
          </defs>

          {/* Torso / mini dark hoodie */}
          <path
            d="M18 74C18 65 28 62 42 62C56 62 66 66 66 76L68 106C68 109 65 110 62 110H22C19 110 16 109 16 106L18 74Z"
            fill="url(#forgeyHoodie)"
            stroke="#ff6b2c"
            strokeOpacity="0.55"
            strokeWidth="1.6"
          />
          {/* Hoodie collar + glowing ember chest icon */}
          <path
            d="M31 63C34 69 50 69 53 63"
            stroke="#fb923c"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M42 75C44.5 79 47 81 47 84.5C47 87.5 44.8 89.5 42 89.5C39.2 89.5 37 87.5 37 84.5C37 81 39.5 79 42 75Z"
            fill="#ff6b2c"
          />

          {/* Visible neck */}
          <rect
            x="35"
            y="53"
            width="14"
            height="12"
            rx="6"
            fill="#fdba74"
          />

          {/* Flame hair crown behind & above head */}
          <path
            d="M42 4C46 12 54 14 58 23C61 20 63 17 63 17C67 26 67 39 62 47C57 55 50 58 42 58C34 58 27 55 22 47C17 39 18 26 23 18C23 18 25 22 28 24C30 14 37 10 42 4Z"
            fill="url(#forgeyFlameHair)"
            stroke="#fff7ed"
            strokeOpacity="0.35"
            strokeWidth="1.4"
          />

          {/* Cute round face */}
          <circle
            cx="42"
            cy="39"
            r="17"
            fill="url(#forgeySkin)"
            stroke="#fb923c"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />

          {/* Expressive eyes & mouth */}
          {mood === "startled" ? (
            <>
              <circle cx="35.5" cy="37" r="4.6" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
              <circle cx="48.5" cy="37" r="4.6" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
              <circle cx="35.5" cy="37" r="1.9" fill="#0f172a" />
              <circle cx="48.5" cy="37" r="1.9" fill="#0f172a" />
              <ellipse cx="42" cy="46.5" rx="3.4" ry="4.2" fill="#0f172a" />
            </>
          ) : (
            <>
              <circle cx="35.5" cy="37" r="3.6" fill="#0f172a" />
              <circle cx="48.5" cy="37" r="3.6" fill="#0f172a" />
              <circle cx="36.8" cy="35.7" r="1.3" fill="#ffffff" />
              <circle cx="49.8" cy="35.7" r="1.3" fill="#ffffff" />
              <ellipse cx="30" cy="42.5" rx="2.8" ry="1.6" fill="#fb7185" opacity="0.65" />
              <ellipse cx="54" cy="42.5" rx="2.8" ry="1.6" fill="#fb7185" opacity="0.65" />
              <path
                d="M37.5 45.2C39.2 47.6 44.8 47.6 46.5 45.2"
                stroke="#0f172a"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Left hand gripping the screen edge */}
          <circle
            cx="16"
            cy="78"
            r="5.5"
            fill="#fed7aa"
            stroke="#fb923c"
            strokeWidth="1.2"
          />

          {/* Right arm + waving/beckoning hand */}
          <g className={mood === "peek" ? "tf-forgey-wave" : undefined}>
            <path
              d="M62 74C71 71 77 63 80 54"
              stroke="#1e293b"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            <path
              d="M62 74C71 71 77 63 80 54"
              stroke="#ff6b2c"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Open waving palm + fingers */}
            <circle cx="81" cy="51" r="6" fill="#fed7aa" stroke="#fb923c" strokeWidth="1.2" />
            <path
              d="M78 46L76 41M81 45L81 39.5M84 46L86 41.5M86 50L90 48"
              stroke="#fed7aa"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

export default PeekingMascot;
