import { finalPrice, formatPrice } from "@/lib/format";
import { monthPlan } from "@/lib/month-plan";
import { cn } from "@/lib/utils";

/** "or ₹999 a month for 6 months". Nothing without a monthly plan. */
export function MonthlyPrice({ course, className }: { course: Parameters<typeof monthPlan>[0] & { currency: string }; className?: string }) {
  const plan = monthPlan(course);
  return plan && <p className={cn("text-sm text-muted-foreground", className)}>or {formatPrice(plan.price, course.currency)} a month for {plan.months} months</p>;
}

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
