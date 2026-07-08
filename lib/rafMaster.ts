/**
 * rafMaster.ts
 * ─────────────
 * ONE requestAnimationFrame loop that drives everything.
 *
 * Rules:
 *  1. GSAP ticker is subordinate — we call gsap.ticker.tick() ourselves.
 *  2. Three.js renderer.render() is called here, not inside the component.
 *  3. Verlet physics steps happen here.
 *  4. Lenis raf() is called here.
 *
 * This prevents the 4-5 competing rAF loops that Framer Motion + GSAP +
 * Three.js + Lenis would otherwise spawn independently.
 */

import gsap from "gsap";

type LoopCallback = (time: number, delta: number) => void;

class RafMaster {
  private callbacks: Set<LoopCallback> = new Set();
  private rafId: number | null = null;
  private lastTime = 0;
  private running = false;

  /** Called once per frame with the master tick. */
  private tick = (time: number) => {
    if (!this.running) return;

    const delta = this.lastTime === 0 ? 16.67 : time - this.lastTime;
    this.lastTime = time;

    // 1. Tick GSAP manually so it shares our RAF.
    //    We pass time in milliseconds as GSAP expects.
    gsap.ticker.tick();

    // 2. Fire all registered callbacks (Lenis, Three.js render, verlet, etc.)
    for (const cb of this.callbacks) {
      try {
        cb(time, delta);
      } catch (e) {
        console.error("[rafMaster] callback error:", e);
      }
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = 0;

    // Tell GSAP NOT to use its own RAF — we drive it manually.
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.sleep();

    this.rafId = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    // Let GSAP run on its own again (e.g. on route change)
    gsap.ticker.wake();
  }

  add(cb: LoopCallback): () => void {
    this.callbacks.add(cb);
    if (!this.running) this.start();
    // Returns a cleanup function
    return () => this.callbacks.delete(cb);
  }

  remove(cb: LoopCallback) {
    this.callbacks.delete(cb);
    if (this.callbacks.size === 0) this.stop();
  }
}

// Singleton — one instance for the entire app lifetime
export const rafMaster = new RafMaster();
