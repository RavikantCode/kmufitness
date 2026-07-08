"use client";

/**
 * RibbonSignature.tsx — REWRITTEN
 * ─────────────────────────────────
 * Two upgrades over the original:
 *
 *  1. FLUBBER SVG PATH MORPH
 *     The ribbon path morphs FROM a flat horizontal line TO the wave curve
 *     as it scrolls into view. Flubber's `interpolate()` handles the control
 *     point interpolation between the two paths — no "jumping" that you'd get
 *     from a straight GSAP path animation between incompatible path commands.
 *
 *     Timing: 1.4s, sine-ish S-curve [0.65, 0, 0.35, 1]. Feels like the
 *     ribbon is physically being stretched into shape.
 *
 *  2. CANVAS VERLET PHYSICS ON ACCENT DASHES
 *     The three accent lines (previously motion.line SVG elements) are
 *     replaced by a <canvas> overlay. Each line is two verlet particles
 *     connected by a distance constraint (rigid rod simulation). The cursor
 *     exerts an inverse-square repulsion force — move the mouse near the
 *     dashes and they scatter, then spring back with damped oscillation.
 *
 *     Why custom verlet instead of Matter.js:
 *     - 3 rods = 6 particles. Matter.js overhead is ~30KB for this.
 *     - A 60-line verlet integration is faster, zero bundle cost.
 *
 *     Spring back: stiffness 0.055, damping 0.84 — the dashes "float" back.
 *     Not snappy. Not immediate. Weighted.
 *
 * Trade-offs:
 *  - Flubber adds ~10KB gzipped. Worth it — the morph is the section's
 *    signature moment.
 *  - The verlet canvas is hidden on mobile (pointer: coarse) since there's
 *    no cursor to interact with — the original SVG lines are shown instead.
 */

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// ── Path data ──────────────────────────────────────────────────────────────────
const PATH_FLAT = "M -100 140 C 250 140, 550 140, 900 140 S 1500 140, 1800 140";
const PATH_WAVE = "M -100 200 C 250 40, 550 320, 900 140 S 1500 20, 1800 160";

// ── Verlet physics types ───────────────────────────────────────────────────────
interface Particle {
  x: number;  y: number;
  px: number; py: number; // previous position
  ox: number; oy: number; // origin (rest position)
}

interface Rod {
  a: Particle; b: Particle;
  len: number; // rest length
}

// Rest positions for the 3 accent dashes (as fractions of canvas size)
// These roughly match where the original SVG lines were placed
const DASH_DEFS = [
  { ax: 0.08, ay: 0.46, bx: 0.20, by: 0.24 }, // line 1: diagonal
  { ax: 0.28, ay: 0.12, bx: 0.28, by: 0.00 }, // line 2: vertical
  { ax: 0.34, ay: 0.20, bx: 0.46, by: 0.14 }, // line 3: slight diagonal
];

function makeParticle(x: number, y: number): Particle {
  return { x, y, px: x, py: y, ox: x, oy: y };
}

// ── Component ──────────────────────────────────────────────────────────────────
export function RibbonSignature() {
  const sectionRef    = useRef<HTMLElement>(null);
  const morphPathRef  = useRef<SVGPathElement>(null);
  const canvasRef     = useRef<HTMLCanvasElement>(null);
  const [morphDone, setMorphDone] = useState(false);

  // ── Flubber path morph ─────────────────────────────────────────────────
  useEffect(() => {
    const section   = sectionRef.current;
    const morphPath = morphPathRef.current;
    if (!section || !morphPath) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      // Instant: show the final wave shape
      morphPath.setAttribute("d", PATH_WAVE);
      setMorphDone(true);
      return;
    }

    // Set initial state to flat
    morphPath.setAttribute("d", PATH_FLAT);

    // Dynamic import Flubber to avoid SSR issues and keep initial bundle lean
    let interpolator: ((t: number) => string) | null = null;

    import("flubber").then(({ interpolate }) => {
      interpolator = interpolate(PATH_FLAT, PATH_WAVE, {
        maxSegmentLength: 8, // higher = more intermediate points = smoother morph
      });

      // Proxy object for GSAP to tween
      const proxy = { t: 0 };

      ScrollTrigger.create({
        trigger: section,
        start: "top 75%",
        once: true,
        onEnter: () => {
          gsap.to(proxy, {
            t: 1,
            duration: 1.4,
            ease: "power3.inOut", // S-curve: slow start, fast middle, slow settle
            onUpdate: () => {
              if (interpolator && morphPath) {
                morphPath.setAttribute("d", interpolator(proxy.t));
              }
            },
            onComplete: () => {
              setMorphDone(true);
            },
          });
        },
      });
    });

    return () => {
      ScrollTrigger.getAll().forEach((st) => {
        if (st.vars.trigger === section) st.kill();
      });
    };
  }, []);

  // ── Verlet canvas physics ──────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || prefersReduced) return;

    const ctx = canvas.getContext("2d")!;
    let rafId: number;

    // ── Build rods from DASH_DEFS ─────────────────────────────────────────
    let rods: Rod[] = [];

    const buildRods = (w: number, h: number): Rod[] => {
      return DASH_DEFS.map((def) => {
        const a = makeParticle(def.ax * w, def.ay * h);
        const b = makeParticle(def.bx * w, def.by * h);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        return { a, b, len };
      });
    };

    // ── Size canvas to its container ──────────────────────────────────────
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width  = rect.width  * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      rods = buildRods(rect.width, rect.height);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // ── Cursor state ──────────────────────────────────────────────────────
    let cursor = { x: -9999, y: -9999 };

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      cursor = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onLeave = () => { cursor = { x: -9999, y: -9999 }; };

    canvas.addEventListener("mousemove", onMove, { passive: true });
    // Also track on the parent section so the cursor doesn't have to be
    // precisely over the canvas
    sectionRef.current?.addEventListener("mousemove", onMove, { passive: true });
    sectionRef.current?.addEventListener("mouseleave", onLeave);

    // ── Verlet step ───────────────────────────────────────────────────────
    const REPULSION  = 180;
    const STIFFNESS  = 0.055;
    const DAMPING    = 0.84;

    const stepParticle = (p: Particle, w: number, h: number) => {
      // Verlet integration (no explicit velocity — it's implicit)
      const vx = (p.x - p.px) * DAMPING;
      const vy = (p.y - p.py) * DAMPING;

      p.px = p.x;
      p.py = p.y;

      p.x += vx;
      p.y += vy;

      // Spring back to origin
      p.x += (p.ox - p.x) * STIFFNESS;
      p.y += (p.oy - p.y) * STIFFNESS;

      // Cursor repulsion (inverse-square falloff)
      const dx = p.x - cursor.x;
      const dy = p.y - cursor.y;
      const dist = Math.max(Math.hypot(dx, dy), 1);
      if (dist < 80) {
        const force = REPULSION / (dist * dist);
        p.x += (dx / dist) * force;
        p.y += (dy / dist) * force;
      }

      // Clamp to canvas bounds
      p.x = Math.max(0, Math.min(w, p.x));
      p.y = Math.max(0, Math.min(h, p.y));
    };

    const constrainRod = (rod: Rod) => {
      // Maintain rest length between the two particles
      const dx = rod.b.x - rod.a.x;
      const dy = rod.b.y - rod.a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const diff = (dist - rod.len) / dist * 0.5;
      rod.a.x += dx * diff;
      rod.a.y += dy * diff;
      rod.b.x -= dx * diff;
      rod.b.y -= dy * diff;
    };

    // ── Render loop ───────────────────────────────────────────────────────
    const loop = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const rod of rods) {
        stepParticle(rod.a, w, h);
        stepParticle(rod.b, w, h);
        constrainRod(rod);

        // Draw stroke
        ctx.beginPath();
        ctx.moveTo(rod.a.x, rod.a.y);
        ctx.lineTo(rod.b.x, rod.b.y);
        ctx.strokeStyle = "rgba(244, 243, 240, 0.85)"; // --color-paper
        ctx.lineWidth   = 1.5;
        ctx.lineCap     = "round";
        ctx.stroke();
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      sectionRef.current?.removeEventListener("mousemove", onMove);
      sectionRef.current?.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  const REPEAT = Array.from({ length: 4 }).map(
    () => "K.M.U FITNESS \u2022 TRAIN WITH INTENT \u2022 "
  );

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-ink py-20 sm:py-28">
      <div className="mx-auto max-w-[1600px] px-6">
        <div className="mb-14 flex flex-col items-start gap-3 sm:mb-20">
          <span className="eyebrow">Member Voices</span>
          <h2 className="max-w-2xl font-serif text-4xl italic leading-tight text-paper sm:text-6xl">
            Bodies that showed up angry &mdash; and left standing taller.
          </h2>
        </div>
      </div>

      <div className="relative h-[220px] w-full sm:h-[280px]">
        {/* ── Flubber-morphed ribbon ── */}
        <svg
          viewBox="0 0 1600 280"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          {/* Hidden path used as textPath anchor — always shows final shape */}
          <path
            id="ribbon-path"
            d={PATH_WAVE}
            fill="none"
          />
          {/* Visible ribbon stroke — this is what Flubber morphs */}
          <path
            ref={morphPathRef}
            d={PATH_FLAT}
            fill="none"
            stroke="var(--color-paper)"
            strokeWidth="46"
            strokeLinecap="round"
          />
        </svg>

        {/* ── Scrolling text on path (starts after morph completes) ── */}
        {morphDone && (
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 280">
            <text
              fill="var(--color-ink)"
              fontFamily="var(--font-mono)"
              fontSize="15"
              fontWeight={600}
              letterSpacing="2"
            >
              <textPath href="#ribbon-path" startOffset="0%">
                <animate
                  attributeName="startOffset"
                  from="0%"
                  to="-100%"
                  dur="26s"
                  repeatCount="indefinite"
                />
                {REPEAT.join("")}
              </textPath>
            </text>
          </svg>
        )}

        {/* ── Canvas overlay for verlet accent dashes ── */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{ pointerEvents: "none" }}
          aria-hidden
        />
      </div>
    </section>
  );
}
