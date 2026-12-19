"use client";

import { useEffect, useRef } from "react";

interface NodeDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rgb: string;
  color: string;
  phase: number;
}

interface SignalPulse {
  fromIdx: number;
  toIdx: number;
  t: number;
  speed: number;
  color: string;
}

const PALETTE = [
  { rgb: "255, 107, 44", color: "#ff6b2c" }, // Ember
  { rgb: "6, 182, 212", color: "#06b6d4" }, // Cyan
  { rgb: "16, 185, 129", color: "#10b981" }, // Emerald
];

/**
 * Interactive dark-obsidian constellation network with traveling signal pulses.
 * Pauses when tab is hidden and respects prefers-reduced-motion.
 */
export function AmbientBackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let time = 0;
    let frameCount = 0;

    const pointer = { x: width / 2, y: height / 2, active: false };
    const nodes: NodeDot[] = [];
    const pulses: SignalPulse[] = [];

    const initNodes = () => {
      nodes.length = 0;
      const count = Math.min(82, Math.max(42, Math.floor((width * height) / 17000)));
      for (let i = 0; i < count; i++) {
        const pick = PALETTE[i % PALETTE.length];
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.36,
          vy: (Math.random() - 0.5) * 0.36,
          r: 3.0 + Math.random() * 2.8,
          rgb: pick.rgb,
          color: pick.color,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes();
    };

    const onMouseMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onMouseLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseleave", onMouseLeave);

    const linkDist = 155;
    const pointerDist = 185;

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      if (animate) {
        for (const n of nodes) {
          if (pointer.active) {
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 9 && distSq < pointerDist * pointerDist) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / pointerDist) * 0.025;
              n.vx += (dx / dist) * force;
              n.vy += (dy / dist) * force;
            }
          }
          const speed = Math.hypot(n.vx, n.vy);
          if (speed > 0.65) {
            n.vx *= 0.96;
            n.vy *= 0.96;
          } else if (speed < 0.12) {
            n.vx *= 1.02;
            n.vy *= 1.02;
          }
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -16) n.x = width + 16;
          if (n.x > width + 16) n.x = -16;
          if (n.y < -16) n.y = height + 16;
          if (n.y > height + 16) n.y = -16;
        }
      }

      const edges: Array<[number, number]> = [];
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < linkDist * linkDist) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / linkDist) * 0.22;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${a.rgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            if (animate && edges.length < 22 && dist > 55) {
              edges.push([i, j]);
            }
          }
        }
      }

      if (animate && frameCount % 20 === 0 && pulses.length < 18 && edges.length > 0) {
        const [fromIdx, toIdx] = edges[Math.floor(Math.random() * edges.length)];
        pulses.push({
          fromIdx,
          toIdx,
          t: 0,
          speed: 0.014 + Math.random() * 0.01,
          color: nodes[fromIdx].color,
        });
      }

      for (let p = pulses.length - 1; p >= 0; p--) {
        const pulse = pulses[p];
        const a = nodes[pulse.fromIdx];
        const b = nodes[pulse.toIdx];
        if (!a || !b) {
          pulses.splice(p, 1);
          continue;
        }
        const px = a.x + (b.x - a.x) * pulse.t;
        const py = a.y + (b.y - a.y) * pulse.t;
        ctx.beginPath();
        ctx.arc(px, py, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = pulse.color;
        ctx.globalAlpha = Math.sin(pulse.t * Math.PI) * 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (animate) {
          pulse.t += pulse.speed;
          if (pulse.t >= 1) pulses.splice(p, 1);
        }
      }

      for (const n of nodes) {
        const breathe = 0.55 + 0.38 * Math.sin(time * 1.3 + n.phase);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 2.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${n.rgb}, ${(breathe * 0.24).toFixed(3)})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${n.rgb}, ${(0.62 + breathe * 0.32).toFixed(3)})`;
        ctx.fill();
      }
    };

    const tick = () => {
      if (!document.hidden) {
        time += 0.016;
        frameCount += 1;
        drawFrame(true);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    if (reducedMotion) {
      drawFrame(false);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="tf-ambient-canvas"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

export default AmbientBackgroundCanvas;
