import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** One choice in a row of filters. The chosen one has the same colour as the main button. */
export function FilterChip({ active, className, ...props }: ComponentProps<"button"> & { active: boolean }) {
  return (
    <button
      type="button" aria-pressed={active}
      className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border bg-card px-5 text-sm font-medium outline-none transition-colors hover:border-gold focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-transparent aria-pressed:bg-primary aria-pressed:text-primary-foreground dark:aria-pressed:bg-gold dark:aria-pressed:text-gold-foreground", className)}
      {...props}
    />
  );
}
