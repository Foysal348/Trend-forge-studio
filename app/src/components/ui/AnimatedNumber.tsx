"use client";

import { useEffect, useRef, useState } from "react";

export interface AnimatedNumberProps {
  value: number;
  formatter: (v: number) => string;
  durationMs?: number;
  className?: string;
}

/**
 * Smooth cubic-ease living metric count-up ticker (respects prefers-reduced-motion).
 */
export function AnimatedNumber({
  value,
  formatter,
  durationMs = 520,
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState<number>(value);
  const prevRef = useRef<number>(value);

  useEffect(() => {
    if (!Number.isFinite(value)) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || durationMs <= 0) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }

    const from = Number.isFinite(prevRef.current) ? prevRef.current : value;
    const to = value;
    if (Math.abs(from - to) < 0.00001) return;

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (to - from) * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevRef.current = value;
    };
  }, [value, durationMs]);

  return <span className={className}>{formatter(display)}</span>;
}

export default AnimatedNumber;
