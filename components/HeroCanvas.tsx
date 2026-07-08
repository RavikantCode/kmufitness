"use client";

/**
 * HeroCanvas.tsx
 * ──────────────
 * Full-viewport Three.js WebGL canvas mounted behind the Hero section.
 *
 * Texture source: /images/hero-bg.png (real photography)
 * Fallback: if the image fails to load, a DataTexture procedural grain
 * is used so the canvas never goes blank.
 *
 * Performance:
 *  - getDeviceTier() === 'low' → component doesn't mount (parent handles CSS fallback).
 *  - Pixel ratio capped at min(dpr, 2) to limit fill-rate on high-DPI screens.
 *  - resize handled via ResizeObserver, not window.onresize.
 *  - All GL resources disposed on unmount.
 */

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { heroVertGLSL, heroFragGLSL } from "@/lib/shaders/heroFrag";
import { rafMaster } from "@/lib/rafMaster";
import { getDeviceTier, tierToFloat } from "@/lib/deviceTier";

interface Props {
  /** Scroll progress 0-1 through the hero section, updated by parent */
  scrollProgress: React.MutableRefObject<number>;
}

// ── Minimal procedural fallback (used only if TextureLoader fails) ────────────
function buildFallbackTexture(): THREE.DataTexture {
  const W = 256, H = 256;
  const data = new Uint8Array(W * H * 4);
  const hash = (x: number, y: number) => {
    let h = (x * 2246822519 + y * 3266489917) >>> 0;
    h = ((h ^ (h >>> 13)) * 374761393) >>> 0;
    return (h >>> 0) / 4294967295;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const v = Math.min(255, 14 + Math.floor((hash(x >> 1, y >> 1) * 0.5 + hash(x >> 2, y >> 2) * 0.5) * 28));
      data[idx] = data[idx+1] = data[idx+2] = v;
      data[idx+3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

// ── Component ─────────────────────────────────────────────────────────────────
export function HeroCanvas({ scrollProgress }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const tier = getDeviceTier();
    // Low-tier: let CSS handle it, don't mount WebGL at all
    if (tier === "low") return;

    // ── Renderer ──────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({
      antialias: false,       // not needed for a fullscreen plane
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // ── Scene / Camera ───────────────────────────────────────────────────
    const scene = new THREE.Scene();
    // Orthographic camera: plane fills exactly [-1,1] in both axes
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // ── Geometry ─────────────────────────────────────────────────────────
    // 32×32 subdivisions — needed for any vertex-level warping later;
    // also breaks up the geometry for better fill-rate distribution
    const geometry = new THREE.PlaneGeometry(2, 2, 32, 32);

    // ── Texture — load real photograph ───────────────────────────────────
    // Start with fallback texture so the canvas renders immediately.
    // TextureLoader replaces it once the image has decoded.
    let texture: THREE.Texture = buildFallbackTexture();

    const loader = new THREE.TextureLoader();
    loader.load(
      "/images/hero-bg.png",
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        // Cover the plane: repeat/offset so the image fills without stretching
        loaded.wrapS = THREE.ClampToEdgeWrapping;
        loaded.wrapT = THREE.ClampToEdgeWrapping;
        // Scale texture to cover the viewport aspect ratio
        const vpAspect = container.clientWidth / container.clientHeight;
        const imgAspect = 16 / 9; // AI images were generated 16:9
        if (vpAspect > imgAspect) {
          loaded.repeat.set(1, imgAspect / vpAspect);
          loaded.offset.set(0, (1 - imgAspect / vpAspect) / 2);
        } else {
          loaded.repeat.set(vpAspect / imgAspect, 1);
          loaded.offset.set((1 - vpAspect / imgAspect) / 2, 0);
        }
        // Dispose fallback and swap in real photo
        texture.dispose();
        texture = loaded;
        uniforms.u_texture.value = loaded;
      },
      undefined,
      () => {
        // Load failed — fallback stays, nothing to do
        console.warn("[HeroCanvas] hero-bg.png failed to load, using procedural fallback");
      }
    );

    // ── Material / Uniforms ───────────────────────────────────────────────
    const uniforms = {
      u_texture:    { value: texture },
      u_time:       { value: 0.0 },
      u_scrollVel:  { value: 0.0 },
      u_scrollProg: { value: 0.0 },
      u_cursor:     { value: new THREE.Vector2(0.5, 0.5) },
      u_resolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
      u_deviceTier: { value: tierToFloat(tier) },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader:   heroVertGLSL,
      fragmentShader: heroFragGLSL,
      uniforms,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // ── Scroll velocity tracking ──────────────────────────────────────────
    let lastScrollY = window.scrollY;
    let rawVelocity = 0;
    let smoothVel = 0;

    const onScroll = () => {
      rawVelocity = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // ── Cursor tracking ───────────────────────────────────────────────────
    const cursor = new THREE.Vector2(0.5, 0.5);
    const targetCursor = new THREE.Vector2(0.5, 0.5);

    const onMouseMove = (e: MouseEvent) => {
      targetCursor.set(
        e.clientX / window.innerWidth,
        1.0 - e.clientY / window.innerHeight  // flip Y: WebGL origin is bottom-left
      );
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    // ── RAF loop callback ─────────────────────────────────────────────────
    const startTime = performance.now();

    const loop = (time: number) => {
      const elapsed = (time - startTime) / 1000; // seconds

      // Exponential decay on scroll velocity — gives the CA effect a "tail"
      // tau = 0.12 means it fades to ~37% in 120ms → feels like inertia
      const tau = 0.12;
      smoothVel += (rawVelocity / 40 - smoothVel) * (1 - Math.exp(-16.67 / (tau * 1000)));
      rawVelocity *= 0.85; // also decay the raw value between scroll events

      // Cursor lerp — smooth lag behind actual mouse position (0.08 = sluggish/weighty)
      cursor.lerp(targetCursor, 0.08);

      // Update uniforms
      uniforms.u_time.value       = elapsed;
      uniforms.u_scrollVel.value  = Math.min(smoothVel, 1.0);
      uniforms.u_scrollProg.value = scrollProgress.current;
      uniforms.u_cursor.value.copy(cursor);

      renderer.render(scene, camera);
    };

    const removeLoop = rafMaster.add(loop);

    // ── Resize ────────────────────────────────────────────────────────────
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      uniforms.u_resolution.value.set(w, h);
    });
    ro.observe(container);

    // ── Cleanup ───────────────────────────────────────────────────────────
    return () => {
      removeLoop();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMouseMove);

      // Dispose everything so the GPU memory is freed on route change
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgress]);

  return (
    <div
      ref={containerRef}
      aria-hidden
      className="absolute inset-0 -top-[10%] h-[120%]"
      style={{ pointerEvents: "none" }}
    />
  );
}
