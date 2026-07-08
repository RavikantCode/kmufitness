"use client";

import { useEffect, useRef } from "react";

export function CustomCursor() {
  const dotRef  = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isTouch        = window.matchMedia("(pointer: coarse)").matches;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Touch devices / reduced-motion: restore native cursor, bail out
    if (isTouch) {
      document.documentElement.style.cursor = "auto";
      return;
    }

    const dot  = dotRef.current!;
    const ring = ringRef.current!;

    // Current mouse position (starts off-screen so cursor doesn't flash at 0,0)
    let mx = -200, my = -200;
    // Ring's lagged position
    let rx = -200, ry = -200;
    let rafId: number;
    let visible = false;

    // ── Dot: follows mouse exactly, no lag ────────────────────────────────
    // We set left/top directly. CSS transform: translate(-50%,-50%) handles
    // centring and is NEVER touched by JS — zero conflict.
    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.left = mx + "px";
      dot.style.top  = my + "px";

      if (!visible) {
        visible = true;
        dot.style.opacity  = "1";
        ring.style.opacity = "1";
      }
    };

    // ── Ring: lerps toward mouse in RAF ───────────────────────────────────
    const LERP = prefersReduced ? 1 : 0.11; // 0.11 = smooth lag, not sluggish

    const tick = () => {
      rx += (mx - rx) * LERP;
      ry += (my - ry) * LERP;
      ring.style.left = rx + "px";
      ring.style.top  = ry + "px";
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    // ── Hover expand: ring grows, dot shrinks on links/buttons ────────────
    const onOver = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a, button, [data-cursor-expand]")) {
        dot.style.transform  = "translate(-50%, -50%) scale(0)";
        ring.style.transform = "translate(-50%, -50%) scale(2.2)";
      }
    };
    const onOut = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a, button, [data-cursor-expand]")) {
        dot.style.transform  = "translate(-50%, -50%) scale(1)";
        ring.style.transform = "translate(-50%, -50%) scale(1)";
      }
    };

    // ── Fade out when mouse leaves the window ─────────────────────────────
    const onLeave  = () => { dot.style.opacity = ring.style.opacity = "0"; };
    const onEnter  = () => { if (visible) { dot.style.opacity = ring.style.opacity = "1"; } };

    window.addEventListener("mousemove",  onMove,  { passive: true });
    document.addEventListener("mouseover",  onOver,  true);
    document.addEventListener("mouseout",   onOut,   true);
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove",  onMove);
      document.removeEventListener("mouseover",  onOver,  true);
      document.removeEventListener("mouseout",   onOut,   true);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      document.documentElement.style.cursor = "auto";
    };
  }, []);

  return (
    <>
      <div ref={dotRef}  className="cursor-dot"  aria-hidden style={{ opacity: 0 }} />
      <div ref={ringRef} className="cursor-ring" aria-hidden style={{ opacity: 0 }} />
    </>
  );
}
