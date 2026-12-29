import { Check } from "lucide-react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { byMonth, monthsLabel, monthSummary, type MonthPlan } from "@/lib/month-plan";
import { cn } from "@/lib/utils";
import type { PublicCourse } from "@/lib/data";

type Props = {
  course: PublicCourse;
  plan: MonthPlan;
  /** Months already open, 0 for a new student. */
  paid: number;
  /** Months chosen now, or null for the whole course. */
  count: number | null;
  fullPrice: number;
  path: string;
};

const option = "flex min-h-11 rounded-lg border bg-background outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:border-gold aria-[current=true]:bg-secondary";

/** Pay for everything, or for as many months as the student likes. The choice lives in the address, and the server works out the price from it. */
export function PlanChoice({ course, plan, paid, count, fullPrice, path }: Props) {
  const left = plan.months - paid;
  const money = (n: number) => formatPrice(n, course.currency);
  const to = (months: number | null) => ({ href: months === null ? path : `${path}?months=${months}`, replace: true, scroll: false, "aria-current": months === count ? ("true" as const) : undefined });
  const opened = byMonth(course.modules, plan.months).filter((m) => m.month > paid && (count === null || m.month <= paid + count));
  return (
    <section aria-labelledby="plan-choice" className="mb-8 border-b pb-8">
      <h2 id="plan-choice" className="text-2xl">{paid ? "How many more months?" : "How would you like to pay?"}</h2>
      {paid ? <p className="mt-1 text-muted-foreground">{monthsLabel(1, paid)} of {plan.months} {paid === 1 ? "is" : "are"} open. Each further month is {money(plan.price)}.</p> : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { title: "Full course", price: money(fullPrice), text: `Pay once. All ${plan.months} months open together.`, link: to(null), chosen: count === null },
            { title: "Month by month", price: `${money(plan.price)} a month`, text: "Open one or more months now, the rest whenever you like.", link: to(1), chosen: count !== null },
          ].map(({ title, price, text, link, chosen }) => (
            <li key={title}>
              <Link {...link} aria-current={chosen ? "true" : undefined} className={cn(option, "h-full items-start gap-3 p-4")}>
                <span aria-hidden="true" className={cn("mt-1 grid size-5 shrink-0 place-items-center rounded-full border", chosen && "border-gold bg-gold text-gold-foreground")}>{chosen && <Check className="size-3.5" />}</span>
                <span><span className="block font-semibold">{title}</span><span className="block text-lg">{price}</span><span className="mt-1 block text-sm text-muted-foreground">{text}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {count !== null && left > 1 && (
        <>
          <h3 id="month-count" className="mt-5 font-sans text-sm font-medium">Months to pay for now</h3>
          <ul aria-labelledby="month-count" className="mt-2 flex flex-wrap gap-2">
            {Array.from({ length: left }, (_, i) => i + 1).map((n) => (
              <li key={n}><Link {...to(n)} aria-label={`${n} ${n === 1 ? "month" : "months"}, ${money(plan.price * n)}`} className={cn(option, "min-w-11 items-center justify-center px-3 font-medium tabular-nums")}>{n}</Link></li>
            ))}
          </ul>
        </>
      )}
      <h3 className="mt-5 font-sans text-sm font-medium">What opens</h3>
      <ul className="mt-2 divide-y rounded-lg border px-4">
        {opened.map(({ month, modules }) => (
          <li key={month} className="flex flex-wrap justify-between gap-x-4 py-2.5 text-sm"><span className="font-medium">Month {month}</span><span className="text-muted-foreground">{modules.length ? monthSummary(modules, (l) => l.hasVideo) : "Lessons coming soon"}</span></li>
        ))}
      </ul>
    </section>
  );
}
