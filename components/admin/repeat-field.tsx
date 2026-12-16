"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SortableItem, SortableList } from "./sortable";

type Props = {
  name: string;
  label: string;
  hint?: string;
  addLabel: string;
  /** Word for one entry, used in button labels ("question", "link"). */
  item: string;
  blank: () => object;
  max?: number;
  className?: string;
  children: (path: string, index: number) => ReactNode;
};

/** A list of small forms that can be added, removed and dragged into order. */
export function RepeatField({ name, label, hint, addLabel, item, blank, max = 50, className, children }: Props) {
  const { control } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name, keyName: "_row" });
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="text-sm font-medium">{label}</legend>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-3 grid gap-3">
        <SortableList ids={fields.map((f) => f._row)} onMove={move}>
          {fields.map((f, i) => (
            <SortableItem key={f._row} id={f._row} label={`${item} ${i + 1}`} className="rounded-lg border bg-card p-3">
              <div className="flex items-start gap-1">
                <div className="grid min-w-0 flex-1 gap-3">{children(`${name}.${i}`, i)}</div>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${item} ${i + 1}`} onClick={() => remove(i)}><Trash2 /></Button>
              </div>
            </SortableItem>
          ))}
        </SortableList>
        {fields.length < max && <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => append(blank())}><Plus /> {addLabel}</Button>}
      </div>
    </fieldset>
  );
}
