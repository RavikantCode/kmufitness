"use client";

/**
 * Hero.tsx — REWRITTEN
 * ─────────────────────
 * Three-layer composition:
 *  1. HeroCanvas  — WebGL plane with custom GLSL shader (grain, CA, cursor warp, vignette)
 *  2. Dark ink veil  — simple overlay div, opacity driven by GSAP ScrollTrigger
 *  3. Text content  — GSAP ScrollTrigger drives wordmark parallax + stagger entry
 *
 * The original Framer Motion useTransform/useScroll pattern is replaced with
 * GSAP ScrollTrigger for two reasons:
 *  a) ScrollTrigger is frame-synced via rafMaster (no competing rAF)
 *  b) We need the scroll progress value as a plain number (not a MotionValue)
 *     to feed into the WebGL shader uniform each frame
 *
 * Easing:
 *  - Wordmark parallax: power2.inOut — physically feels like weight being dragged
 *  - Text stagger entry: expo.out (fast attack, long tail) — characters land with mass
 *  - Veil opacity: linear — a linear overlay change reads as lighting, not "animation"
 *
 * Trade-offs:
 *  - HeroCanvas is SSR-safe (useEffect-gated, client-only).
 *  - On low-tier devices, HeroCanvas doesn't mount — img tag
 *    with CSS parallax serves as fallback.
 */

import { useEffect, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Image from "next/image";
import { HeroCanvas } from "./HeroCanvas";
import { getDeviceTier } from "@/lib/deviceTier";

gsap.registerPlugin(ScrollTrigger);

export function Hero() {
  const sectionRef    = useRef<HTMLElement>(null);
  const wordmarkRef   = useRef<HTMLHeadingElement>(null);
  const taglineRef    = useRef<HTMLParagraphElement>(null);
  const ctaRef        = useRef<HTMLAnchorElement>(null);
  const eyebrowRef    = useRef<HTMLSpanElement>(null);
  const veilRef       = useRef<HTMLDivElement>(null);
  const scrollRef     = useRef<HTMLDivElement>(null);

  // Shared mutable ref — updated by ScrollTrigger, read by HeroCanvas RAF loop
  const scrollProgress = useRef(0);

  useEffect(() => {
    const section   = sectionRef.current;
    const wordmark  = wordmarkRef.current;
    const tagline   = taglineRef.current;
    const cta       = ctaRef.current;
    const eyebrow   = eyebrowRef.current;
    const veil      = veilRef.current;
    const scrollHint = scrollRef.current;
    if (!section || !wordmark || !tagline || !cta || !eyebrow || !veil) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ── Entry animation — plays once on load ──────────────────────────────
    if (!prefersReduced) {
      // Stagger the three text layers into view on load
      const entryTl = gsap.timeline({ delay: 0.1 });

      entryTl
        .fromTo(
          eyebrow,
          { opacity: 0, y: 12, filter: "blur(4px)" },
          { opacity: 1, y: 0,  filter: "blur(0px)", duration: 0.8, ease: "power2.out" }
        )
        .fromTo(
          wordmark,
          { opacity: 0, y: 60, scale: 0.97 },
          { opacity: 1, y: 0,  scale: 1,    duration: 1.1, ease: "expo.out" },
          "-=0.4" // overlap with eyebrow
        )
        .fromTo(
          [tagline, cta],
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.12 },
          "-=0.5"
        )
        .fromTo(
          scrollHint,
          { opacity: 0 },
          { opacity: 1, duration: 0.6 },
          "-=0.2"
        );
    }

    // ── Scroll-linked parallax ────────────────────────────────────────────
    if (!prefersReduced) {
      // Wordmark drifts up and fades as user scrolls out of hero
      gsap.to(wordmark, {
        y: -220,
        opacity: 0,
        scale: 1.08,
        ease: "power2.inOut",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom top",
          scrub: 1.2,  // 1.2s lag — feels like the wordmark has inertia
        },
      });

      // Veil darkens as section exits — linear because it's a lighting shift
      gsap.to(veil, {
        opacity: 0.78,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            scrollProgress.current = self.progress;
          },
        },
      });

      // Scroll hint fades out early
      gsap.to(scrollHint, {
        opacity: 0,
        ease: "power1.in",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "20% top",
          scrub: true,
        },
      });
    }

    return () => {
      ScrollTrigger.getAll().forEach((st) => {
        if (st.vars.trigger === section) st.kill();
      });
    };
  }, []);

  const tier = typeof window !== "undefined" ? getDeviceTier() : "high";

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative flex h-[100svh] min-h-[640px] items-center justify-center overflow-hidden"
    >
      {/* ── Layer 1: Background ── */}
      {tier !== "low" ? (
        // WebGL canvas — renders real photo + shader effects
        <HeroCanvas scrollProgress={scrollProgress} />
      ) : (
        // CSS fallback for low-tier / no-WebGL devices
        <div className="absolute inset-0 -top-[10%] h-[120%] overflow-hidden">
          <Image
            src="/images/hero-bg.png"
            alt=""
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
        </div>
      )}

      {/* ── Layer 2: Ink veil — opacity animated by ScrollTrigger ── */}
      <div
        ref={veilRef}
        className="absolute inset-0 bg-ink"
        style={{ opacity: 0.35 }}
      />

      {/* ── Layer 3: Content ── */}
      <div className="relative z-10 flex w-full max-w-[1600px] flex-col items-center px-6 text-center">
        <span ref={eyebrowRef} className="eyebrow mb-6" style={{ opacity: 0 }}>
          Strength &amp; Conditioning — Est. Mumbai
        </span>

        <h1
          ref={wordmarkRef}
          className="font-display select-none text-[22vw] font-black leading-[0.82] tracking-tight sm:text-[16vw] md:text-[13vw]"
          style={{ opacity: 0 }}
        >
          K.M.U
        </h1>

        <p
          ref={taglineRef}
          className="mt-8 max-w-md font-serif text-2xl italic text-steel sm:text-3xl"
          style={{ opacity: 0 }}
        >
          Train with intent. Recover with discipline.
        </p>

        <a
          ref={ctaRef}
          href="#join"
          className="mt-10 border border-paper px-8 py-3 text-xs uppercase tracking-[0.25em] transition-colors hover:bg-paper hover:text-ink"
          style={{ opacity: 0 }}
        >
          Start a Trial Week
        </a>
      </div>

      {/* ── Scroll hint ── */}
      <div
        ref={scrollRef}
        className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-3"
        style={{ opacity: 0 }}
      >
        <span className="eyebrow">Scroll</span>
        <span className="h-10 w-px bg-line" />
      </div>
    </section>
  );
}
