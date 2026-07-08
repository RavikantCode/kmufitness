/**
 * flubber.d.ts
 * ─────────────
 * Hand-written type declarations for flubber@0.4.x
 * (no @types/flubber on DefinitelyTyped as of 2025)
 */

declare module "flubber" {
  /** Options for all interpolation functions */
  interface InterpolateOptions {
    /** Maximum length of segments to split paths into before interpolating.
     *  Lower = smoother morph but more processing. Default 10. */
    maxSegmentLength?: number;
    /** If true, throws on invalid paths instead of returning null. Default false. */
    string?: boolean;
  }

  /**
   * Interpolate between two SVG path `d` strings.
   * Returns a function that takes t (0-1) and returns the intermediate path string.
   */
  export function interpolate(
    fromPath: string,
    toPath: string,
    options?: InterpolateOptions
  ): (t: number) => string;

  /**
   * Interpolate from one path to multiple paths.
   * Returns an array of interpolator functions.
   */
  export function separate(
    fromPath: string,
    toPaths: string[],
    options?: InterpolateOptions
  ): Array<(t: number) => string>;

  /**
   * Interpolate from multiple paths into one.
   */
  export function combine(
    fromPaths: string[],
    toPath: string,
    options?: InterpolateOptions
  ): Array<(t: number) => string>;

  /**
   * Interpolate between multiple paths.
   * Both arrays must have the same length.
   */
  export function interpolateAll(
    fromPaths: string[],
    toPaths: string[],
    options?: InterpolateOptions
  ): Array<(t: number) => string>;
}
