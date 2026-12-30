"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Four lines of text. A "Read more" button appears only when some of it is cut off. */
export function ClampedText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const observer = new ResizeObserver(() => setCut(el.scrollHeight > el.clientHeight + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, text]);

  return (
    <div className={className}>
      <p ref={ref} className={cn("whitespace-pre-line", !open && "line-clamp-4")}>{text}</p>
      {(cut || open) && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 min-h-9 rounded-sm text-sm font-medium text-gold-text underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
