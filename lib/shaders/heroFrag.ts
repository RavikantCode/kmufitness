/**
 * heroFrag.ts
 * ────────────
 * Raw GLSL fragment shader for the K.M.U hero canvas.
 * Written from scratch — not a CodePen paste.
 *
 * UNIFORMS
 * ────────
 *   u_texture     sampler2D   The background image/noise texture
 *   u_time        float       Elapsed time in seconds (from Date.now())
 *   u_scrollVel   float       Scroll velocity, exponentially smoothed, 0–1
 *                             High value = fast scroll, decays to 0 when stopped
 *   u_scrollProg  float       Hero section scroll progress 0 (top) → 1 (bottom)
 *   u_cursor      vec2        Normalized cursor position in NDC [0,1] space
 *   u_resolution  vec2        Canvas size in pixels — for aspect-correct warp
 *   u_deviceTier  float       0=low, 1=mid, 2=high — gates expensive features
 *
 * TECHNIQUE BREAKDOWN
 * ───────────────────
 * 1. Cursor lens warp (HIGH only)
 *    A radial "barrel" distortion that pulls UVs toward the cursor.
 *    Falloff is smoothstepped over 40% of screen radius so it feels local.
 *    Max offset: ±0.06 UV units — enough to see but not nauseating.
 *
 * 2. Chromatic aberration from scroll velocity (MID + HIGH)
 *    Each RGB channel is sampled at a slightly offset UV.
 *    Offset magnitude = u_scrollVel * 0.014.
 *    Because u_scrollVel is exponentially smoothed CPU-side, the aberration
 *    "smears" on quick scroll and fades gracefully when you stop — not a hard
 *    on/off flash.
 *
 * 3. Film grain — fBm noise (MID + HIGH)
 *    4-octave fractional Brownian motion noise applied over the texture.
 *    Animated with u_time at 0.7 rad/s in UV-X and 0.5 rad/s in UV-Y so
 *    it drifts rather than pulses. Amplitude 0.035 — just enough to break
 *    up the gradient without looking noisy.
 *
 * 4. Vignette (ALL tiers)
 *    Elliptical darkening. Strength = 0.45 at rest, grows to 0.80 at
 *    u_scrollProg=1. The aspect ratio of the ellipse (0.7 horizontal)
 *    keeps it from looking like a perfect circle, which reads as "effect"
 *    rather than natural shadow fall-off.
 */

export const heroVertGLSL = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const heroFragGLSL = /* glsl */ `
  precision highp float;

  uniform sampler2D u_texture;
  uniform float     u_time;
  uniform float     u_scrollVel;
  uniform float     u_scrollProg;
  uniform vec2      u_cursor;
  uniform vec2      u_resolution;
  uniform float     u_deviceTier;

  varying vec2 vUv;

  // ── Noise utilities ────────────────────────────────────────────────────── //

  // Low-cost hash — avoids texture lookups for grain
  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }

  // Bilinear-smooth value noise
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    // Quintic interpolation — smoother than smoothstep, no derivative kink
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(hash(i),               hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  // 4-octave fBm — stacked octaves give "film grain" character
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5)); // slight rotation per octave breaks axis alignment
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p  = rot * p * 2.1 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  // ── Main ───────────────────────────────────────────────────────────────── //

  void main() {
    vec2 uv = vUv;

    // 1. Cursor lens warp — barrel distortion (HIGH tier only)
    //    Aspect-corrected: multiply delta.x by resolution ratio so the
    //    "radius" of influence is circular in screen-space, not UV-space.
    if (u_deviceTier >= 2.0) {
      float aspect       = u_resolution.x / u_resolution.y;
      vec2  cursorNDC    = u_cursor;                     // already 0-1
      vec2  delta        = uv - cursorNDC;
      delta.x           *= aspect;                       // aspect-correct
      float dist         = length(delta);
      // Falloff: full warp at 0, fades out by 40% screen radius
      float falloff      = 1.0 - smoothstep(0.0, 0.4, dist);
      float warpStr      = 0.06 * falloff;
      // Pull UVs toward cursor (negative = attract, positive = repel)
      uv                -= normalize(delta) / aspect * warpStr * falloff;
    }

    // 2. Chromatic aberration from scroll velocity (MID + HIGH)
    float aberr = u_scrollVel * 0.014;
    vec4 col;
    if (u_deviceTier >= 1.0 && aberr > 0.0001) {
      // Each channel sampled at a slightly different UV offset
      // R offset right (+X), B offset left (-X) — classical CA look
      float r = texture2D(u_texture, uv + vec2( aberr, 0.0)).r;
      float g = texture2D(u_texture, uv              ).g;
      float b = texture2D(u_texture, uv - vec2( aberr, 0.0)).b;
      col = vec4(r, g, b, 1.0);
    } else {
      col = texture2D(u_texture, uv);
    }

    // 3. Film grain — animated fBm drift (MID + HIGH)
    if (u_deviceTier >= 1.0) {
      // UV scaled up so grain is small; time drives drift at different
      // rates per axis so it never looks looping
      float grain = fbm(uv * 220.0 + vec2(u_time * 0.7, u_time * 0.5)) - 0.5;
      // 0.035 amplitude: visible enough to texture, subtle enough to read
      // as "quality film" not "compression artefact"
      col.rgb += grain * 0.035;
    }

    // 4. Vignette (ALL tiers)
    // vigStr grows from 0.45 (resting) to 0.80 (fully scrolled through hero)
    float vigStr = 0.45 + u_scrollProg * 0.35;
    // Aspect-skew the ellipse horizontally so wide screens don't over-darken
    vec2 vigUV   = (uv * 2.0 - 1.0) * vec2(0.70, 1.0);
    float vignette = 1.0 - dot(vigUV, vigUV) * vigStr;
    vignette = clamp(vignette, 0.0, 1.0);
    col.rgb *= vignette;

    gl_FragColor = col;
  }
`;
