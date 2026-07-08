/**
 * Stand-in for real photography. K.M.U doesn't have shot assets loaded
 * into this build yet, so every image slot in the site renders one of
 * these — a duotone gradient + grain, never a broken <img>. Swap the
 * `src` prop on <Image> once real photos exist; the surrounding
 * component code doesn't need to change.
 */
export function PhotoPlaceholder({
  className = "",
  label,
  tone = "dark",
}: {
  className?: string;
  label?: string;
  tone?: "dark" | "light";
}) {
  const bg =
    tone === "dark"
      ? "linear-gradient(155deg, #050505 0%, #232320 45%, #0a0a0a 100%)"
      : "linear-gradient(155deg, #d8d6d0 0%, #f4f3f0 50%, #c7c5be 100%)";

  return (
    <div
      className={`relative overflow-hidden grain ${className}`}
      style={{ background: bg }}
      aria-hidden={!label}
    >
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.18]"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
      >
        <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" strokeWidth="0.2" />
        <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeWidth="0.2" />
        <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeWidth="0.15" />
      </svg>
      {label && (
        <span
          className={`eyebrow absolute bottom-3 left-3 ${
            tone === "dark" ? "text-steel" : "text-ink/50"
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
}
