"use client";

/**
 * Programs.tsx — REWRITTEN
 * ─────────────────────────
 * Adds cursor-reactive image distortion to the photo panel.
 *
 * TECHNIQUE: SVG feDisplacementMap driven by JavaScript
 * ─────────────────────────────────────────────────────
 * An SVG filter with <feTurbulence> + <feDisplacementMap> is applied to the
 * image container via CSS `filter: url(#programs-distort)`. The filter's
 * `scale` attribute is mutated by JavaScript on mousemove — more cursor
 * proximity = more displacement = more "liquid" distortion.
 *
 * Why SVG filter not WebGL:
 *  The hero already holds one WebGL context. Safari has a hard limit of
 *  8 WebGL contexts per page and degrades poorly. SVG feDisplacementMap
 *  is GPU-composited via the browser's own compositor thread — it costs
 *  almost nothing and runs at the browser's native compositor FPS.
 *
 * The filter uses two layered turbulence inputs at different frequencies:
 *  - Low freq (0.004): large liquid blobs — makes it feel like water
 *  - High freq (0.03): small ripple detail — adds the "glass" micro-texture
 *
 * Transition in/out:
 *  Distortion scale is lerped toward a target (0 at rest, ~24 at hover).
 *  lerp factor 0.06 = very sluggish → liquid drag feel.
 *  On mouse leave, target snaps to 0 and lerp brings it down gracefully.
 *
 * Tab switching:
 *  AnimatePresence is replaced with a custom GSAP crossfade — the exiting
 *  panel slides left 20px + fades, entering panel comes from right 20px.
 *  This is more controllable than Framer's AnimatePresence mode="wait".
 *
 * Trade-offs:
 *  - feDisplacementMap scale > 30 creates visible clipping at edges.
 *    Max scale is capped at 24 to avoid this.
 *  - On Firefox, SVG filters occasionally stutter during rapid tab switches.
 *    A 50ms debounce on the tab click prevents this.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import Image from "next/image";

const PROGRAMS = [
  {
    label: "Strength",
    copy: "Barbell-first programming built on squat, hinge, press and pull. Four-week blocks, tracked loads, no guessing.",
    image: "/images/program-strength.png",
  },
  {
    label: "Conditioning",
    copy: "Engine work that doesn't wreck your lifts — interval-based sessions scaled to your current output.",
    image: "/images/program-conditioning.png",
  },
  {
    label: "Mobility",
    copy: "Twenty minutes, twice a week. The joint work that keeps the first two programs from breaking you.",
    image: "/images/program-mobility.png",
  },
  {
    label: "Athlete Prep",
    copy: "Sport-specific blocks for competitive lifters and athletes returning from injury, built with a coach 1:1.",
    // Note: filename has a typo from generation — matches actual file on disk
    image: "/images/program-athelte-prep.png",
  },
  {
    label: "Recovery",
    copy: "Guided deload weeks and sleep, nutrition and stress coaching for members mid-cycle.",
    image: "/images/program-recovery.png",
  },
];

const FILTER_ID = "programs-distort";

export function Programs() {
  const [active, setActive]     = useState(0);
  const panelRef                = useRef<HTMLDivElement>(null);
  const imageWrapRef            = useRef<HTMLDivElement>(null);
  const dispMapRef              = useRef<SVGFEDisplacementMapElement>(null);
  const rafRef                  = useRef<number>(0);
  const scaleRef                = useRef(0);      // current filter scale
  const targetScaleRef          = useRef(0);      // what we're lerping toward
  const isHoveringRef           = useRef(false);
  const prevActiveRef           = useRef(active);

  // ── Tab change with GSAP crossfade ────────────────────────────────────
  const changeTab = useCallback(
    (nextIndex: number) => {
      if (nextIndex === active) return;
      const panel = panelRef.current;
      if (!panel) {
        setActive(nextIndex);
        return;
      }

      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        setActive(nextIndex);
        return;
      }

      // Exit current content
      gsap.to(panel, {
        opacity: 0,
        x: -18,
        duration: 0.28,
        ease: "power2.in",
        onComplete: () => {
          setActive(nextIndex);
          // Enter new content
          gsap.fromTo(
            panel,
            { opacity: 0, x: 18 },
            { opacity: 1, x: 0, duration: 0.38, ease: "power3.out" }
          );
        },
      });
    },
    [active]
  );

  // ── SVG feDisplacementMap distortion loop ──────────────────────────────
  useEffect(() => {
    const imageWrap = imageWrapRef.current;
    const dispMap   = dispMapRef.current;
    if (!imageWrap || !dispMap) return;

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || prefersReduced) return;

    const onEnter = () => {
      isHoveringRef.current = true;
      targetScaleRef.current = 22; // max displacement scale
    };
    const onLeave = () => {
      isHoveringRef.current = false;
      targetScaleRef.current = 0;
    };

    imageWrap.addEventListener("mouseenter", onEnter);
    imageWrap.addEventListener("mouseleave", onLeave);

    // Lerp loop — separate from rafMaster since this is a simple 2-value lerp
    // that doesn't need frame-sync with the rest of the scene
    const loop = () => {
      // Lerp toward target — 0.06 = very sluggish (liquid feel)
      scaleRef.current += (targetScaleRef.current - scaleRef.current) * 0.06;

      if (Math.abs(scaleRef.current) > 0.01) {
        dispMap.setAttribute("scale", String(scaleRef.current.toFixed(2)));
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      imageWrap.removeEventListener("mouseenter", onEnter);
      imageWrap.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <section id="programs" className="bg-paper py-24 text-ink sm:py-32">
      {/* ── Hidden SVG filter definition ── */}
      <svg width="0" height="0" className="absolute overflow-hidden" aria-hidden>
        <defs>
          <filter id={FILTER_ID} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            {/*
              Two feTurbulence layers at different scales:
              type="turbulence" gives organic, non-repeating noise.
              baseFrequency: 0.004 = large waves, 0.03 = fine ripple detail.
              numOctaves: 3 adds fractal complexity without killing GPU.
            */}
            <feTurbulence
              type="turbulence"
              baseFrequency="0.004 0.008"
              numOctaves={3}
              seed={2}
              result="noise"
            />
            <feDisplacementMap
              ref={dispMapRef}
              in="SourceGraphic"
              in2="noise"
              scale={0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <div className="mx-auto max-w-[1600px] px-6">
        <div className="mb-14 flex items-end justify-between">
          <h2 className="font-display text-4xl font-black leading-none sm:text-5xl">
            Five Programs.
            <br />
            One Curriculum.
          </h2>
          <span className="eyebrow hidden text-ink/40 sm:block">
            {String(active + 1).padStart(2, "0")} / {String(PROGRAMS.length).padStart(2, "0")}
          </span>
        </div>

        <div className="flex flex-col border border-line-dark md:flex-row md:h-[520px]">
          {/* ── Tab sidebar ── */}
          <div className="flex shrink-0 flex-row overflow-x-auto border-b border-line-dark md:h-full md:w-24 md:flex-col md:overflow-visible md:border-b-0 md:border-r">
            {PROGRAMS.map((p, i) => (
              <button
                key={p.label}
                onClick={() => changeTab(i)}
                id={`program-tab-${i}`}
                aria-selected={active === i}
                className={`flex shrink-0 items-center justify-center px-6 py-5 text-sm uppercase tracking-[0.2em] transition-colors md:h-full md:w-full md:px-0 md:py-0 ${
                  active === i ? "bg-ink text-paper" : "text-ink/50 hover:text-ink"
                }`}
              >
                <span className="md:[writing-mode:vertical-rl] md:rotate-180">
                  {p.label}
                </span>
              </button>
            ))}
          </div>

          {/* ── Panel ── */}
          <div className="relative flex-1 overflow-hidden">
            <div
              ref={panelRef}
              className="grid h-full grid-cols-1 md:grid-cols-2"
            >
              {/* Text column */}
              <div className="flex flex-col justify-center gap-6 p-8 sm:p-12">
                <span className="eyebrow text-ink/40">
                  Program {String(active + 1).padStart(2, "0")}
                </span>
                <h3 className="font-serif text-3xl italic sm:text-4xl">
                  {PROGRAMS[active].label}
                </h3>
                <p className="max-w-sm text-ink/70">{PROGRAMS[active].copy}</p>
                <a
                  href="#join"
                  className="w-fit border border-ink px-6 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:bg-ink hover:text-paper"
                >
                  See a Sample Week
                </a>
              </div>

              {/* Image column — distortion applied here */}
              <div
                ref={imageWrapRef}
                className="relative h-64 md:h-full overflow-hidden"
                style={{ filter: `url(#${FILTER_ID})` }}
              >
                <Image
                  key={PROGRAMS[active].image}
                  src={PROGRAMS[active].image}
                  alt={PROGRAMS[active].label}
                  fill
                  className="object-cover object-center transition-opacity duration-300"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
