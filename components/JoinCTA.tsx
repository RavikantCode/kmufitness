"use client";

/**
 * JoinCTA.tsx
 * ────────────
 * The "Your first week is on us." section.
 *
 * Animation:
 *  - Eyebrow fades + slides up on scroll-into-view
 *  - Headline: SplitType word-level reveal with custom stagger (words not chars —
 *    the headline is short so word-level reads better than char-level here)
 *  - Body + CTA: fade-up with slight delay after headline
 *
 * Easing: expo.out (attack + long tail) — matches the Intensity char reveal
 * so the whole page feels like one coherent motion language.
 */

import { useEffect, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import SplitType from "split-type";

gsap.registerPlugin(ScrollTrigger);

export function JoinCTA() {
  const sectionRef  = useRef<HTMLElement>(null);
  const eyebrowRef  = useRef<HTMLSpanElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const bodyRef     = useRef<HTMLParagraphElement>(null);
  const ctaRef      = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const section  = sectionRef.current;
    const eyebrow  = eyebrowRef.current;
    const headline = headlineRef.current;
    const body     = bodyRef.current;
    const cta      = ctaRef.current;
    if (!section || !eyebrow || !headline || !body || !cta) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      gsap.set([eyebrow, headline, body, cta], { opacity: 1, y: 0 });
      return;
    }

    // ── Split headline into words ─────────────────────────────────────────
    const split = new SplitType(headline, { types: "words", tagName: "span" });
    const words = split.words ?? [];

    gsap.set([eyebrow, words, body, cta], { opacity: 0, y: 30 });
    gsap.set(headline, { opacity: 1 }); // container visible, words hidden

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top 80%",
        once: true,
      },
    });

    tl.to(eyebrow, {
      opacity: 1, y: 0,
      duration: 0.7, ease: "expo.out",
    })
    .to(words, {
      opacity: 1, y: 0,
      duration: 0.9, ease: "expo.out",
      stagger: 0.055, // word-level stagger — deliberate, not a rush
    }, "-=0.3")
    .to([body, cta], {
      opacity: 1, y: 0,
      duration: 0.7, ease: "power3.out",
      stagger: 0.1,
    }, "-=0.4");

    return () => {
      split.revert();
      ScrollTrigger.getAll().forEach((st) => {
        if (st.vars.trigger === section) st.kill();
      });
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="join"
      className="bg-paper py-24 text-ink sm:py-32"
    >
      <div className="mx-auto flex max-w-[1600px] flex-col items-center px-6 text-center">
        <span
          ref={eyebrowRef}
          className="eyebrow text-ink/50"
          style={{ opacity: 0 }}
        >
          Start Today
        </span>
        <h2
          ref={headlineRef}
          className="mt-4 max-w-2xl font-display text-5xl font-black leading-[0.95] sm:text-7xl"
          style={{ opacity: 0 }}
        >
          Your first week is on us.
        </h2>
        <p
          ref={bodyRef}
          className="mt-6 max-w-md text-ink/70"
          style={{ opacity: 0 }}
        >
          No card, no contract. Walk in, meet a coach, and see if K.M.U is
          the ceiling you&apos;ve been missing.
        </p>
        <a
          ref={ctaRef}
          href="#top"
          className="mt-10 border border-ink px-8 py-3 text-xs uppercase tracking-[0.25em] transition-colors hover:bg-ink hover:text-paper"
          style={{ opacity: 0 }}
        >
          Start a Trial Week
        </a>
      </div>
    </section>
  );
}
