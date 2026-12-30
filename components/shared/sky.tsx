import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { KundliChart } from "./kundli-chart";

/** Left and top in percent, size in pixels. Fixed, so the server and the browser draw the same sky. */
const STARS: [left: number, top: number, size: number][] = [
  [4, 14, 2], [11, 72, 3], [19, 8, 2], [27, 88, 2], [36, 18, 2], [44, 62, 3], [51, 9, 3], [57, 82, 2],
  [63, 30, 2], [71, 7, 2], [78, 90, 3], [85, 16, 3], [91, 58, 2], [96, 28, 2], [97, 84, 2],
];

/** A few quiet stars behind the hero. Decorative only. */
export function Stars() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {STARS.map(([left, top, size], i) => (
        <span key={i} className="twinkle absolute rounded-full bg-deep-gold opacity-60" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${(i * 7) % 5}s` } as CSSProperties} />
      ))}
    </div>
  );
}

/** The kundli inside a dial that turns once in four minutes, with a soft glow behind it. Decorative only. */
export function KundliDial({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative aspect-square", className)}>
      <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(closest-side,var(--deep-gold),transparent)] opacity-20" />
      <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" className="absolute inset-0 size-full animate-[spin_240s_linear_infinite] opacity-60">
        <circle cx="200" cy="200" r="197" strokeWidth="1" />
        <circle cx="200" cy="200" r="190" strokeWidth="6" pathLength="360" strokeDasharray="0.4 4.6" />
        <circle cx="200" cy="200" r="187" strokeWidth="12" pathLength="360" strokeDasharray="0.7 29.3" />
      </svg>
      <KundliChart className="absolute inset-[17%] size-[66%]" />
    </div>
  );
}
