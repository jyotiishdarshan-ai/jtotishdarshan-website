import { finalPrice, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Price({ course, className }: { course: { price: number; discountPrice: number | null; currency: string }; className?: string }) {
  const now = finalPrice(course);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className="font-semibold">{now === 0 ? "Free" : formatPrice(now, course.currency)}</span>
      {course.discountPrice !== null && (
        <s className="text-[0.75em] text-muted-foreground"><span className="sr-only">Regular price </span>{formatPrice(course.price, course.currency)}</s>
      )}
    </p>
  );
}
