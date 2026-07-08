/**
 * lenisInstance.ts
 * ─────────────────
 * Singleton Lenis smooth-scroll instance.
 *
 * Lenis is hooked into rafMaster so there is NO second requestAnimationFrame
 * loop. Lenis emits scroll events that GSAP ScrollTrigger listens to.
 *
 * Usage:
 *   import { initLenis, getLenis } from '@/lib/lenisInstance'
 *   initLenis()  // call once in LenisProvider
 *   getLenis()   // read the current instance anywhere
 */

import Lenis from "lenis";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { rafMaster } from "./rafMaster";

gsap.registerPlugin(ScrollTrigger);

let instance: Lenis | null = null;
let removeFromLoop: (() => void) | null = null;

export function initLenis(): Lenis {
  if (instance) return instance;

  instance = new Lenis({
    // lerp controls the "weight" of the scroll — 0.08 feels heavy/luxurious
    // (think Locomotive.ca). 0.1 is snappier, 0.06 is very slow.
    lerp: 0.08,
    // autoRaf: false — we drive Lenis ourselves via rafMaster
    autoRaf: false,
  });

  // Connect Lenis to GSAP ScrollTrigger
  instance.on("scroll", ScrollTrigger.update);

  // Hook Lenis into the master RAF loop — it gets called every frame
  removeFromLoop = rafMaster.add((time) => {
    instance?.raf(time);
  });

  return instance;
}

export function getLenis(): Lenis | null {
  return instance;
}

export function destroyLenis() {
  if (removeFromLoop) {
    removeFromLoop();
    removeFromLoop = null;
  }
  instance?.destroy();
  instance = null;
}
