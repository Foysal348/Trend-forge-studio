"use client";

import { useEffect, useRef } from "react";

export interface RevenueWaveCanvasProps {
  className?: string;
}

/**
 * 60fps zero-dependency 3D-projected flowing silk ribbon wave for the Hero banner.
 * Responds subtly to pointer movement, pauses when hidden, respects prefers-reduced-motion.
 */
export function RevenueWaveCanvas({ className = "" }: RevenueWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 1;
    let height = 1;
    let t = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerRef.current.targetX = Math.max(
          0,
          Math.min(1, (e.clientX - rect.left) / rect.width)
        );
        pointerRef.current.targetY = Math.max(
          0,
          Math.min(1, (e.clientY - rect.top) / rect.height)
        );
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });

    const ribbons = [
      { color: "rgba(255, 107, 44, 0.34)", amp: 28, freq: 0.0085, speed: 0.9, yOff: 0.38 },
      { color: "rgba(6, 182, 212, 0.28)", amp: 24, freq: 0.0105, speed: -0.7, yOff: 0.52 },
      { color: "rgba(16, 185, 129, 0.22)", amp: 20, freq: 0.007, speed: 0.55, yOff: 0.66 },
    ];

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * 0.06;
      p.y += (p.targetY - p.y) * 0.06;

      for (const r of ribbons) {
        for (let strand = 0; strand < 4; strand++) {
          ctx.beginPath();
          const strandOffset = (strand - 1.5) * 9;
          for (let x = 0; x <= width; x += 14) {
            const normX = x / width;
            const wave1 = Math.sin(x * r.freq + t * r.speed + strand * 0.38) * r.amp;
            const wave2 =
              Math.cos(x * r.freq * 0.55 - t * r.speed * 0.7 + p.x * 2.2) *
              (r.amp * 0.45);
            const y =
              height * r.yOff +
              strandOffset +
              (p.y - 0.5) * 18 +
              wave1 * (0.65 + normX * 0.35) +
              wave2;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = r.color;
          ctx.lineWidth = strand === 1 ? 1.8 : 1.05;
          ctx.stroke();
        }
      }
    };

    const loop = () => {
      if (!document.hidden) {
        t += 0.018;
        draw();
      }
      rafId = window.requestAnimationFrame(loop);
    };

    if (reducedMotion) {
      draw();
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        opacity: 0.78,
        zIndex: 0,
      }}
    />
  );
}

export default RevenueWaveCanvas;
