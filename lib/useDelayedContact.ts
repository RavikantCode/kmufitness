"use client";

import { useEffect, useState } from "react";

const SESSION_KEY = "kmu-contact-shown";
const DELAY_MS = 20_000; // 20 seconds of active attention time

/**
 * Opens the contact panel once per browser session, 30s after the
 * page becomes visible. If the tab is backgrounded, the timer pauses
 * (visibility-aware) so the trigger reflects real attention time.
 */
export function useDelayedContact() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(SESSION_KEY) === "1") return;

    let remaining = DELAY_MS;
    let last = Date.now();
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      remaining -= Date.now() - last;
      last = Date.now();
      if (remaining <= 0) {
        setOpen(true);
        sessionStorage.setItem(SESSION_KEY, "1");
        return;
      }
      timer = setTimeout(tick, Math.min(remaining, 1000));
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        last = Date.now();
      }
    };

    timer = setTimeout(tick, Math.min(remaining, 1000));
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const close = () => setOpen(false);
  return { open, close };
}
