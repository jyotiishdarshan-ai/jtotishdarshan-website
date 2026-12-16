"use client";

import { useEffect, type ReactNode } from "react";
import { FormProvider, type FieldValues, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";

type Props<T extends FieldValues> = { form: UseFormReturn<T>; onSubmit: () => void; busy: boolean; saveLabel?: string; extra?: ReactNode; children: ReactNode };

/** Wraps any admin form: save bar that stays in reach, and a warning before leaving with unsaved changes. */
export function EditorShell<T extends FieldValues>({ form, onSubmit, busy, saveLabel = "Save", extra, children }: Props<T>) {
  const dirty = form.formState.isDirty;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // Links inside the app do not trigger beforeunload, so ask before following them too.
    const ask = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || link.closest("[contenteditable]")) return;
      if (window.confirm("Leave without saving your changes?")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", ask, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", ask, true);
    };
  }, [dirty]);
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); onSubmit(); }}>
        {children}
        <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <p className="text-sm text-muted-foreground" role="status">{dirty ? "Unsaved changes" : ""}</p>
          <div className="flex gap-2">{extra}<Button type="submit" disabled={busy}>{busy ? "Saving…" : saveLabel}</Button></div>
        </div>
      </form>
    </FormProvider>
  );
}

/** A titled block inside a long form. */
export function FormSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="border-t py-8 first:border-t-0 first:pt-0">
      <h2 className="text-2xl">{title}</h2>
      {hint && <p className="mt-1 text-muted-foreground">{hint}</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2 [&>*]:min-w-0">{children}</div>
    </section>
  );
}
