import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = { eyebrow?: string; title: string; text?: string; /** Extra room below, for a card that sits over the edge. */ overlap?: boolean; children?: ReactNode };

/** The coloured band at the top of the student's own pages. */
export function StudentHeader({ eyebrow, title, text, overlap = false, children }: Props) {
  return (
    <div className="bg-deep text-deep-foreground">
      <div className={cn("wrap flex flex-wrap items-end justify-between gap-x-8 gap-y-6 py-10 md:py-14", overlap && "pb-28 md:pb-32")}>
        <div className="min-w-0">
          {eyebrow && <p className="text-deep-gold">{eyebrow}</p>}
          <h1 className="mt-1 text-4xl md:text-5xl">{title}</h1>
          {text && <p className="mt-3 text-deep-foreground/85">{text}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-3">{children}</div>}
      </div>
    </div>
  );
}
