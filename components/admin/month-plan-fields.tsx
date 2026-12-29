"use client";

import { useWatch } from "react-hook-form";
import { NumberField, SelectField, SwitchField } from "@/components/forms/fields";
import { finalPrice, formatPrice } from "@/lib/format";
import { byMonth, MAX_MONTHS, monthSummary } from "@/lib/month-plan";
import type { CourseModule } from "@/lib/validations/content";
import { FormSection } from "./editor-shell";

/** The number of months in the plan, or 0 while monthly payment is off. */
export function usePlanMonths() {
  const [on, months] = useWatch({ name: ["monthlyPlan", "months"] }) as [boolean, number];
  return on ? Math.min(MAX_MONTHS, Math.max(1, Math.floor(months) || 1)) : 0;
}

export function MonthlyPayment() {
  const [on, months, monthlyPrice, price, discountPrice, currency] = useWatch({ name: ["monthlyPlan", "months", "monthlyPrice", "price", "discountPrice", "currency"] }) as [boolean, number, number, number, number | null, string];
  const total = (months || 0) * (monthlyPrice || 0);
  return (
    <FormSection title="Monthly payment" hint="Let students pay for one or more months at a time. They see only the months they have paid for.">
      <SwitchField name="monthlyPlan" label="Students can pay month by month" hint="They can still pay the full price once and open everything." className="sm:col-span-2" />
      {on && (
        <>
          <NumberField name="months" label="Number of months" min={2} step={1} required />
          <NumberField name="monthlyPrice" label="Price of one month" required hint={total > 0 ? `All ${months} months: ${formatPrice(total, currency)}. Paying once: ${formatPrice(finalPrice({ price: price || 0, discountPrice }), currency)}.` : undefined} />
          <p className="text-sm text-muted-foreground sm:col-span-2">Next, choose a month for each chapter in the Curriculum below.</p>
        </>
      )}
    </FormSection>
  );
}

/** Which month opens a chapter. */
export function MonthField({ name, months, className }: { name: string; months: number; className?: string }) {
  const value = Number(useWatch({ name })) || 1;
  // Keeps a month that no longer exists in the list, so the error next to it makes sense.
  const options = Array.from({ length: Math.max(months, value) }, (_, i) => ({ value: String(i + 1), label: `Month ${i + 1}` }));
  return <SelectField name={name} label="Opens in" options={options} numeric className={className} />;
}

/** What students get each month, kept up to date while the admin edits. */
export function MonthOverview({ months }: { months: number }) {
  const modules = (useWatch({ name: "modules" }) as CourseModule[] | undefined) ?? [];
  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 className="font-sans font-medium">What students get each month</h3>
      <ul className="mt-2 divide-y text-sm">
        {byMonth(modules, months).map(({ month, modules: own }) => (
          <li key={month} className="flex flex-wrap justify-between gap-x-4 py-2">
            <span className="font-medium">Month {month}</span>
            <span className="text-muted-foreground">{own.length ? monthSummary(own, (l) => l.videoSource !== "none") : "Nothing yet"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
