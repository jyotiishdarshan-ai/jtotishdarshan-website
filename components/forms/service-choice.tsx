"use client";

import { Clock } from "lucide-react";
import { useId } from "react";
import { useField, type Option } from "./fields";

export type ServiceOption = Option & { duration?: string; fee?: string };

/** The services as cards, so their length and fee can be compared before choosing. */
export function ServiceChoice({ name, services }: { name: string; services: ServiceOption[] }) {
  const id = useId();
  const { field, error } = useField(name);
  return (
    <div role="radiogroup" aria-label="Service" aria-required="true" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} className="grid gap-3">
      {services.map((s, i) => (
        <label key={s.value} className="flex cursor-pointer items-center gap-4 rounded-lg border bg-background p-4 transition-colors hover:border-gold has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring dark:has-checked:border-gold dark:has-checked:ring-gold">
          <input
            type="radio" name={field.name} value={s.value} checked={field.value === s.value} ref={i === 0 ? field.ref : undefined}
            onChange={() => field.onChange(s.value)} onBlur={field.onBlur} className="size-5 shrink-0 accent-primary outline-none dark:accent-gold"
          />
          <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span>
              <span className="block font-medium">{s.label}</span>
              {s.duration && <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="size-3.5" aria-hidden="true" />{s.duration}</span>}
            </span>
            {s.fee && <span className="font-heading text-xl font-semibold">{s.fee}</span>}
          </span>
        </label>
      ))}
      {error && <p id={`${id}-error`} className="text-sm text-destructive">{error.message}</p>}
    </div>
  );
}
