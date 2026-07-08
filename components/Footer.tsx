export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-ink pt-20">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-16 px-6 pb-16 md:flex-row md:justify-between md:px-10">
        <div className="flex flex-col gap-4">
          <span className="font-display text-2xl font-black">K.M.U</span>
          <p className="max-w-[220px] text-sm text-steel">
            Andheri West, Mumbai.
            <br />
            Open 05:00 &ndash; 23:00.
          </p>
        </div>

        <div className="flex flex-wrap gap-16 sm:gap-24">
          <div className="flex flex-col gap-3">
            <span className="eyebrow text-steel/70">Sitemap</span>
            <a href="#programs" className="w-fit text-sm hover:underline">
              Programs
            </a>
            <a href="#method" className="w-fit text-sm hover:underline">
              The Method
            </a>
            <a href="#join" className="w-fit text-sm hover:underline">
              Join
            </a>
          </div>

          <div className="flex flex-col gap-3">
            <span className="eyebrow text-steel/70">Connect</span>
            <a href="#" className="w-fit text-sm hover:underline">
              Instagram
            </a>
            <a href="#" className="w-fit text-sm hover:underline">
              YouTube
            </a>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-line px-6 py-6 text-xs text-steel md:px-10">
        <span>&copy; K.M.U Fitness &mdash; {new Date().getFullYear()}</span>
        <div className="flex gap-6">
          <a href="#" className="hover:underline">
            Privacy
          </a>
          <a href="#" className="hover:underline">
            Terms
          </a>
        </div>
      </div>

      {/* oversized background wordmark, cropped — the quiet signature echo */}
      <div
        aria-hidden
        className="pointer-events-none select-none overflow-hidden font-display font-black leading-[0.75] text-[22vw] text-paper/[0.04] whitespace-nowrap"
      >
        K.M.U FITNESS
      </div>
    </footer>
  );
}
