import { finalPrice, formatMinutes, plural } from "@/lib/format";

export const MAX_MONTHS = 24;

type Priced = { price: number; discountPrice: number | null; monthlyPlan?: boolean; months?: number; monthlyPrice?: number };
export type MonthPlan = { months: number; price: number };

/** The monthly plan of a course, or null when it can only be bought as a whole. Courses saved before plans existed have none. */
export function monthPlan(c: Priced): MonthPlan | null {
  return c.monthlyPlan && c.months && c.months > 1 && c.monthlyPrice && finalPrice(c) > 0 ? { months: c.months, price: c.monthlyPrice } : null;
}

/** How many months a student has opened, counted from the first. Null means the whole course. */
export type PaidMonths = number | null;

export const monthOf = (m: { month?: number }) => m.month ?? 1;
export const isMonthOpen = (month: number, paid: PaidMonths) => paid === null || month <= paid;
export const monthsLeft = (c: Priced, paid: PaidMonths) => (paid === null ? 0 : Math.max(0, (monthPlan(c)?.months ?? 0) - paid));

export type Quote = { amount: number; fromMonth: number | null; toMonth: number | null };

/**
 * What a student pays now. `count` is the number of further months, or null for the whole course at its full price.
 * Null when that cannot be bought, such as the whole course after some months were already paid for.
 */
export function quote(course: Priced, paid: number, count: number | null): Quote | null {
  if (count === null) return paid ? null : { amount: finalPrice(course), fromMonth: null, toMonth: null };
  const plan = monthPlan(course);
  if (!plan || !Number.isInteger(count) || count < 1 || count > plan.months - paid) return null;
  return { amount: Math.round(plan.price * count * 100) / 100, fromMonth: paid + 1, toMonth: paid + count };
}

/** "Month 2", "Months 2 to 4", or "" for the whole course. */
export function monthsLabel(from: number | null | undefined, to: number | null | undefined) {
  if (!from || !to) return "";
  return from === to ? `Month ${from}` : `Months ${from} to ${to}`;
}

type CountedModule = { month?: number; lessons: { durationMinutes: number }[] };

/** The chapters of a course split by month. Months without chapters are included, so gaps are visible. */
export function byMonth<M extends CountedModule>(modules: M[], months: number) {
  return Array.from({ length: months }, (_, i) => ({ month: i + 1, modules: modules.filter((m) => monthOf(m) === i + 1) }));
}

/** "2 chapters, 8 lessons, 5 videos, 3 hr" */
export function monthSummary<M extends CountedModule>(modules: M[], hasVideo: (lesson: M["lessons"][number]) => boolean) {
  const lessons = modules.flatMap((m) => m.lessons as M["lessons"][number][]);
  const videos = lessons.filter(hasVideo).length;
  return [
    plural(modules.length, "chapter"), plural(lessons.length, "lesson"), videos ? plural(videos, "video") : "",
    formatMinutes(lessons.reduce((n, l) => n + (l.durationMinutes || 0), 0)),
  ].filter(Boolean).join(", ");
}
