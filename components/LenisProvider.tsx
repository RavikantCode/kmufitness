"use client";

/**
 * LenisProvider.tsx
 * ─────────────────
 * Client component that initialises Lenis smooth scroll once, at the root
 * of the app. Lenis is wired into rafMaster (not its own RAF loop).
 *
 * Also registers GSAP ScrollTrigger's scroller proxy so that ScrollTrigger
 * timelines respond to Lenis scroll position instead of native scrollTop.
 *
 * prefers-reduced-motion: initLenis() is skipped entirely — users get
 * native scroll, all ScrollTrigger animations are instant.
 */

import { useEffect } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { initLenis, destroyLenis, getLenis } from "@/lib/lenisInstance";
import { rafMaster } from "@/lib/rafMaster";

gsap.registerPlugin(ScrollTrigger);

export function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Respect prefers-reduced-motion — don't init Lenis, leave native scroll
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!prefersReduced) {
      const lenis = initLenis();

      // GSAP ScrollTrigger proxy: tells ScrollTrigger to read Lenis's
      // interpolated scroll position rather than window.scrollY.
      // Without this, ScrollTrigger would be 1-2 frames behind Lenis.
      ScrollTrigger.scrollerProxy(document.documentElement, {
        scrollTop(value) {
          if (arguments.length && value !== undefined) {
            lenis.scrollTo(value, { immediate: true });
          }
          return lenis.scroll;
        },
        getBoundingClientRect() {
          return {
            top: 0,
            left: 0,
            width: window.innerWidth,
            height: window.innerHeight,
          };
        },
        pinType: "transform",
      });

      ScrollTrigger.addEventListener("refresh", () => lenis.resize());
      ScrollTrigger.refresh();

      // Start the master RAF loop
      rafMaster.start();
    }

    return () => {
      destroyLenis();
      ScrollTrigger.clearScrollMemory();
    };
  }, []);

  return <>{children}</>;
}
