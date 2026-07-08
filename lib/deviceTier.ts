/**
 * deviceTier.ts
 * ─────────────
 * Single-pass GPU/CPU capability probe that runs once on the client
 * and returns a stable tier for the entire session.
 *
 * Tiers:
 *   'high' — ≥8 logical cores + WebGL2 + not mobile → full shader suite
 *   'mid'  — ≥4 cores + WebGL (1 or 2) → grain + scroll effects, no cursor warp
 *   'low'  — anything else → CSS fallbacks only, no WebGL canvas
 */

export type DeviceTier = "high" | "mid" | "low";

let cached: DeviceTier | null = null;

export function getDeviceTier(): DeviceTier {
  // Guard for SSR — server always returns 'high' so components render
  // the full markup; actual capability is gated in useEffect on the client.
  if (typeof window === "undefined") return "high";
  if (cached) return cached;

  const cores = navigator.hardwareConcurrency ?? 2;
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Quick WebGL capability probe — creates a throw-away context
  const canvas = document.createElement("canvas");
  const gl =
    canvas.getContext("webgl2") ??
    canvas.getContext("webgl") ??
    canvas.getContext("experimental-webgl");
  const hasWebGL = !!gl;
  const hasWebGL2 = !!canvas.getContext("webgl2");

  // Dispose the probe context immediately
  if (gl && "getExtension" in gl) {
    const ext = (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context");
    if (ext) ext.loseContext();
  }

  if (prefersReduced) {
    cached = "low";
  } else if (cores >= 8 && hasWebGL2 && !isMobile) {
    cached = "high";
  } else if (cores >= 4 && hasWebGL) {
    cached = "mid";
  } else {
    cached = "low";
  }

  return cached;
}

/** Numeric value passed to GLSL uniforms: low=0, mid=1, high=2 */
export function tierToFloat(tier: DeviceTier): number {
  return tier === "high" ? 2 : tier === "mid" ? 1 : 0;
}
