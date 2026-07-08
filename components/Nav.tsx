"use client";

import { useEffect, useState } from "react";

export function Nav({ onMenu }: { onMenu: () => void }) {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${
        solid ? "bg-ink/90 backdrop-blur border-b border-line" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-5 md:px-10">
        <a href="#top" className="font-display text-xl font-black tracking-wide">
          K.M.U
        </a>

        <nav className="hidden items-center gap-10 md:flex">
          <a href="#programs" className="eyebrow hover:text-paper transition-colors">
            Programs
          </a>
          <a href="#method" className="eyebrow hover:text-paper transition-colors">
            The Method
          </a>
          <a href="#reviews" className="eyebrow hover:text-paper transition-colors">
            Members
          </a>
          <a
            href="#join"
            className="border border-paper px-5 py-2 text-xs uppercase tracking-[0.2em] transition-colors hover:bg-paper hover:text-ink"
          >
            Join
          </a>
        </nav>

        <button onClick={onMenu} aria-label="Open menu" className="flex items-center gap-3">
          <span className="eyebrow hidden sm:inline">Menu</span>
          <span className="flex flex-col gap-[5px]">
            <span className="block h-[1.5px] w-6 bg-paper" />
            <span className="block h-[1.5px] w-6 bg-paper" />
          </span>
        </button>
      </div>
    </header>
  );
}
