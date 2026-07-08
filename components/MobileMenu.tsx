"use client";

import { AnimatePresence, motion } from "framer-motion";

const LINKS = [
  { label: "Home", href: "#top" },
  { label: "The Method", href: "#method" },
  { label: "Programs", href: "#programs" },
  { label: "Members", href: "#reviews" },
  { label: "Join", href: "#join" },
];

export function MobileMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ y: "-100%" }}
          animate={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-50 flex flex-col bg-paper text-ink"
        >
          <div className="flex items-center justify-between px-6 py-6 md:px-10">
            <span className="font-display text-lg font-black">K.M.U</span>
            <button
              onClick={onClose}
              className="flex items-center gap-2 text-sm uppercase tracking-[0.2em]"
            >
              Close
              <span className="text-lg leading-none">×</span>
            </button>
          </div>

          <nav className="flex flex-1 flex-col gap-2 px-6 pt-4 md:px-10">
            {LINKS.map((link, i) => (
              <motion.a
                key={link.label}
                href={link.href}
                onClick={onClose}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + i * 0.06, duration: 0.4 }}
                className={`font-serif italic text-4xl sm:text-5xl px-4 py-3 transition-colors ${
                  i === 0 ? "bg-ink text-paper" : "hover:pl-6"
                }`}
              >
                {link.label}
              </motion.a>
            ))}
          </nav>

          <div className="flex flex-col gap-6 border-t border-line-dark px-6 py-8 text-sm sm:flex-row sm:justify-between md:px-10">
            <div className="flex flex-col gap-2">
              <span className="eyebrow text-ink/50">Socials</span>
              <a href="#" className="w-fit hover:underline">Instagram</a>
              <a href="#" className="w-fit hover:underline">YouTube</a>
            </div>
            <div className="flex flex-col gap-2">
              <span className="eyebrow text-ink/50">Visit</span>
              <span>Andheri West, Mumbai</span>
              <span>Open 05:00 – 23:00</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
