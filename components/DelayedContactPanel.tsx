"use client";

/**
 * DelayedContactPanel.tsx — REDESIGNED
 * ──────────────────────────────────────
 * Split-panel modal inspired by Sculpt Society / Lusion-tier lead-capture.
 *
 * Layout:
 *  ┌──────────────────────┬──────────────────┐
 *  │  Text + form (left)  │  Coach photo     │
 *  │                      │  (right, full    │
 *  │  Eyebrow             │   bleed image)   │
 *  │  Headline            │                  │
 *  │  Body                │                  │
 *  │  Email input         │                  │
 *  │  CTA button          │                  │
 *  │  Dismiss link        │                  │
 *  └──────────────────────┴──────────────────┘
 *
 * Appears centered (viewport overlay), not bottom-right, after 20s.
 * GSAP drives the entry — backdrop fades, panel scales + translates from
 * slightly below center. Exit is the reverse.
 *
 * On mobile: image hides, form takes full width.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useDelayedContact } from "@/lib/useDelayedContact";

export function DelayedContactPanel() {
  const { open, close } = useDelayedContact();
  const [email, setEmail]   = useState("");
  const [sent, setSent]     = useState(false);
  const backdropRef         = useRef<HTMLDivElement>(null);
  const panelRef            = useRef<HTMLDivElement>(null);

  // ── GSAP enter / exit ────────────────────────────────────────────────────
  useEffect(() => {
    const backdrop = backdropRef.current;
    const panel    = panelRef.current;
    if (!backdrop || !panel) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (open) {
      if (prefersReduced) {
        gsap.set([backdrop, panel], { opacity: 1, y: 0, scale: 1 });
        return;
      }
      // Set start state
      gsap.set(backdrop, { opacity: 0, pointerEvents: "auto" });
      gsap.set(panel,    { opacity: 0, y: 48, scale: 0.97 });

      // Backdrop fades first, then panel springs in
      const tl = gsap.timeline();
      tl.to(backdrop, { opacity: 1, duration: 0.4, ease: "power2.out" })
        .to(panel,    { opacity: 1, y: 0, scale: 1,
                        duration: 0.65, ease: "expo.out" }, "-=0.15");
    } else {
      if (prefersReduced) {
        gsap.set([backdrop, panel], { opacity: 0, pointerEvents: "none" });
        return;
      }
      const tl = gsap.timeline();
      tl.to(panel,    { opacity: 0, y: 24, scale: 0.98,
                        duration: 0.35, ease: "power3.in" })
        .to(backdrop, { opacity: 0, pointerEvents: "none",
                        duration: 0.25, ease: "power2.in" }, "-=0.1");
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  // Close on backdrop click (not on panel click)
  const onBackdropClick = (e: React.MouseEvent) => {
    if (e.target === backdropRef.current) close();
  };

  // Close on Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    /* ── Backdrop ── */
    <div
      ref={backdropRef}
      onClick={onBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm px-4"
      style={{ opacity: 0, pointerEvents: "none" }}
      role="presentation"
    >
      {/* ── Panel ── */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Start a trial week at K.M.U"
        className="relative flex w-full max-w-3xl overflow-hidden border border-line bg-ink-2 shadow-[0_32px_80px_rgba(0,0,0,0.7)]"
        style={{ opacity: 0 }}
      >
        {/* ── Close button ── */}
        <button
          onClick={close}
          aria-label="Close"
          suppressHydrationWarning
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center text-steel transition-colors hover:text-paper"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <line x1="1" y1="1" x2="15" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="15" y1="1" x2="1" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        {/* ── Left: Text + form ── */}
        <div className="flex flex-1 flex-col justify-center gap-5 p-8 sm:p-10 md:p-12">
          <span className="eyebrow text-steel">Still deciding?</span>

          {!sent ? (
            <>
              <h2 className="font-serif text-3xl italic leading-tight text-paper sm:text-4xl">
                Come train a week<br />on us.
              </h2>
              <p className="max-w-xs text-sm text-steel">
                No card, no contract. Leave your email and a coach
                will set up your first session within a day.
              </p>

              <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  suppressHydrationWarning
                  className="border border-line bg-transparent px-4 py-3.5 text-sm text-paper placeholder:text-steel/50 focus:outline-none focus:border-paper transition-colors"
                  aria-label="Email address"
                />
                <button
                  type="submit"
                  suppressHydrationWarning
                  className="bg-paper px-4 py-3.5 text-xs font-bold uppercase tracking-[0.25em] text-ink transition-colors hover:bg-steel"
                >
                  Claim Trial Week
                </button>
              </form>

              <button
                onClick={close}
                suppressHydrationWarning
                className="text-left text-xs text-steel/50 underline underline-offset-4 transition-colors hover:text-steel"
              >
                No thanks
              </button>
            </>
          ) : (
            <>
              <h2 className="font-serif text-3xl italic leading-tight text-paper sm:text-4xl">
                You&apos;re on<br />the list.
              </h2>
              <p className="max-w-xs text-sm text-steel">
                A coach will reach out within a day to lock in your first session.
                See you on the floor.
              </p>
              <button
                onClick={close}
                className="mt-2 w-fit border border-line px-6 py-3 text-xs uppercase tracking-[0.2em] text-steel transition-colors hover:border-paper hover:text-paper"
              >
                Close
              </button>
            </>
          )}
        </div>

        {/* ── Right: Coach photo ── */}
        <div className="relative hidden w-[260px] shrink-0 md:block lg:w-[300px]">
          <Image
            src="/images/coach-meera.png"
            alt="Coach Meera"
            fill
            className="object-cover object-top"
            sizes="300px"
            priority
          />
          {/* Gradient fade to left so the photo blends into the panel */}
          <div className="absolute inset-0 bg-gradient-to-r from-ink-2/60 via-transparent to-transparent" />
          {/* Bottom label */}
          <span className="eyebrow absolute bottom-4 left-4 text-paper/70">
            Coach — Meera
          </span>
        </div>
      </div>
    </div>
  );
}
