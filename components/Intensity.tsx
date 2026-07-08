"use client";

/**
 * Intensity.tsx — REWRITTEN
 * ──────────────────────────
 * Replaces Framer Motion per-word whileInView with:
 *
 *  1. SplitType — splits "Does your training have a ceiling?" into individual
 *     <char> spans at the DOM level. This gives us per-character control.
 *
 *  2. GSAP ScrollTrigger timeline — ONE timeline drives ALL characters.
 *     Stagger is 0.022s per char. The timeline is scrubbed to scroll progress
 *     so the characters animate as you scroll into the section, not all at once.
 *     This is the key difference from whileInView: you feel each character
 *     landing in sequence as you scroll.
 *
 *  3. Custom easing per property:
 *     - y (drop):       expo.out — fast fall, long float at rest
 *     - opacity:        power2.in (entering) — doesn't pop, builds
 *     - blur:           power1.inOut — blur clears slightly before the letter
 *                       lands, so it sharpens INTO position not after
 *
 *  4. Parallax cards — upgraded from Framer useTransform to GSAP scrub.
 *     Left card: slower (scrub 1.8), right card: faster (scrub 0.9).
 *     Each gets a subtle rotateZ oscillation (±3deg) so they feel like
 *     they're being affected by the scroll airflow.
 *
 * Trade-offs:
 *  - SplitType mutates the DOM — we re-split on window resize to handle
 *    reflow (e.g. font size changes at breakpoints).
 *  - On prefers-reduced-motion: characters appear at full opacity with
 *    no stagger — content is immediately readable.
 */

import { useEffect, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import SplitType from "split-type";
import Image from "next/image";

gsap.registerPlugin(ScrollTrigger);

const HEADLINE = "Does your training have a ceiling?";

export function Intensity() {
  const sectionRef    = useRef<HTMLElement>(null);
  const headlineRef   = useRef<HTMLHeadingElement>(null);
  const bodyRef       = useRef<HTMLParagraphElement>(null);
  const cardLeftRef   = useRef<HTMLDivElement>(null);
  const cardRightRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section   = sectionRef.current;
    const headline  = headlineRef.current;
    const body      = bodyRef.current;
    const cardLeft  = cardLeftRef.current;
    const cardRight = cardRightRef.current;
    if (!section || !headline || !body) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ── Reduced motion fallback ───────────────────────────────────────────
    if (prefersReduced) {
      gsap.set(headline, { opacity: 1 });
      gsap.set(body,     { opacity: 1 });
      return;
    }

    // ── Split headline into characters ────────────────────────────────────
    const split = new SplitType(headline, {
      types: "chars,words",
      tagName: "span",
    });

    const chars = split.chars ?? [];

    // Hide headline initially — characters will animate in
    gsap.set(headline, { opacity: 1 }); // show container
    gsap.set(chars, { opacity: 0, y: 44, filter: "blur(8px)" });

    // ── Character stagger timeline ────────────────────────────────────────
    const charTl = gsap.timeline({ paused: true });

    charTl.to(chars, {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      // expo.out: letters drop with speed and float at rest — feels "heavy"
      ease: "expo.out",
      duration: 0.9,
      stagger: {
        each: 0.022, // 22ms per char — tight enough to read as one wave
        ease: "power1.in", // stagger itself accelerates → chars arrive in a rush
      },
    });

    // Body text follows after chars finish
    charTl.fromTo(
      body,
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" },
      "-=0.3"
    );

    // ScrollTrigger scrubs the timeline — chars reveal AS you scroll in
    ScrollTrigger.create({
      trigger: section,
      start: "top 80%",
      end: "top 30%",
      scrub: 1.0, // 1s lag — characters don't snap, they flow
      animation: charTl,
    });

    // ── Background image parallax + scale ────────────────────────────────
    const bgEl = section.querySelector(".intensity-bg") as HTMLElement | null;
    if (bgEl) {
      gsap.fromTo(
        bgEl,
        { scale: 1.15 },
        {
          scale: 1.0,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    }

    // ── Floating coach cards — staggered parallax ─────────────────────────
    if (cardLeft) {
      gsap.fromTo(
        cardLeft,
        { y: 60, rotate: -4 },
        {
          y: -20,
          rotate: -2,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.8, // slower scrub = card lags more = feels heavier
          },
        }
      );
    }
    if (cardRight) {
      gsap.fromTo(
        cardRight,
        { y: -40, rotate: 3 },
        {
          y: 30,
          rotate: 5,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.9, // faster scrub = card moves ahead of scroll
          },
        }
      );
    }

    // ── Background blur/brightness — linked to scroll progress ────────────
    const filterTl = gsap.timeline({ paused: true });
    filterTl.fromTo(
      ".intensity-bg-inner",
      { filter: "blur(10px) brightness(0.55)" },
      { filter: "blur(0px) brightness(1.0)", ease: "power1.out", duration: 1 }
    );

    ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "55% center",
      scrub: 0.8,
      animation: filterTl,
    });

    // ── Resize: re-split on breakpoint changes ────────────────────────────
    const onResize = () => {
      split.revert();
      split.split({ types: "chars,words" });
    };
    const mql = window.matchMedia("(min-width: 768px)");
    mql.addEventListener("change", onResize);

    return () => {
      mql.removeEventListener("change", onResize);
      split.revert();
      ScrollTrigger.getAll().forEach((st) => {
        if (st.vars.trigger === section || st.vars.trigger === ".intensity-bg") st.kill();
      });
    };
  }, []);

  return (
    <section id="method" ref={sectionRef} className="relative h-[130vh]">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        {/* Background with class hook for GSAP targeting */}
        <div className="intensity-bg absolute inset-0">
          <div className="intensity-bg-inner h-full w-full relative" style={{ filter: "blur(10px) brightness(0.55)" }}>
            <Image
              src="/images/intensity-bg.png"
              alt=""
              fill
              className="object-cover object-center"
              sizes="100vw"
            />
          </div>
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/20 to-ink/70" />

        <div className="relative z-10 flex max-w-4xl flex-col items-center px-6 text-center">
          <h2
            ref={headlineRef}
            className="font-serif text-4xl italic leading-[1.1] sm:text-6xl md:text-7xl"
            style={{ opacity: 0 }}
            aria-label={HEADLINE}
          >
            {HEADLINE}
          </h2>
          <p ref={bodyRef} className="mt-8 max-w-xl text-sm text-steel sm:text-base" style={{ opacity: 0 }}>
            Most gyms sell equipment and hope. K.M.U runs every member through a tested
            strength curriculum, coached in small groups, measured every four weeks.
            No ceiling &mdash; just the next block.
          </p>
        </div>

        {/* Coach cards */}
        <div
          ref={cardLeftRef}
          className="absolute bottom-10 left-4 hidden w-40 border border-line sm:block md:left-10 md:w-52 overflow-hidden"
          style={{ rotate: "-4deg" }}
        >
          <div className="relative aspect-[3/4]">
            <Image
              src="/images/coach-arjun.png"
              alt="Coach Arjun"
              fill
              className="object-cover object-top"
              sizes="(max-width: 768px) 160px, 208px"
            />
          </div>
        </div>

        <div
          ref={cardRightRef}
          className="absolute right-4 top-16 hidden w-36 border border-line sm:block md:right-10 md:w-48 overflow-hidden"
          style={{ rotate: "3deg" }}
        >
          <div className="relative aspect-[3/4]">
            <Image
              src="/images/coach-meera.png"
              alt="Coach Meera"
              fill
              className="object-cover object-top"
              sizes="(max-width: 768px) 144px, 192px"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
