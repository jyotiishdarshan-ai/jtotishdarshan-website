"use client";

import { m } from "framer-motion";

/** House positions in a North Indian chart, first house at the top, counted anticlockwise. */
const HOUSES: [x: number, y: number][] = [
  [200, 104], [100, 52], [50, 104], [104, 200], [50, 300], [100, 350], [200, 300], [300, 350], [350, 300], [296, 200], [350, 104], [300, 52],
];
const SIGNS = ["५", "६", "७", "८", "९", "१०", "११", "१२", "१", "२", "३", "४"];
/** Mercury and Venus stay near the Sun, and Rahu and Ketu face each other, as in a real chart. */
const GRAHAS: Record<number, string> = { 1: "सू बु", 2: "शु", 4: "मं", 5: "गु", 8: "श", 10: "चं", 3: "के", 9: "रा" };
const LINES = ["M4 4H396V396H4Z", "M4 4L396 396", "M396 4L4 396", "M200 4L396 200L200 396L4 200Z"];

/** The site's signature drawing: a kundli, drawn line by line. Decorative only. */
export function KundliChart({ className, animate = true }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke">
        {LINES.map((d, i) => (
          <m.path
            key={d}
            d={d}
            initial={animate ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, delay: i * 0.25, ease: "easeInOut" }}
          />
        ))}
      </g>
      <g fill="currentColor" textAnchor="middle" style={{ fontFamily: "var(--font-tiro), serif" }}>
        {HOUSES.map(([x, y], i) => {
          const graha = GRAHAS[i + 1];
          return (
            <m.g key={i} initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: 1 + i * 0.07, duration: 0.5 }}>
              <text x={x} y={graha ? y - 12 : y + 5} fontSize="13" opacity="0.6">{SIGNS[i]}</text>
              {graha && <text x={x} y={y + 14} fontSize="21">{graha}</text>}
            </m.g>
          );
        })}
      </g>
    </svg>
  );
}
