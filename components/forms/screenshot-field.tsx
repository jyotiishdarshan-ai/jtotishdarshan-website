"use client";

import { ImageUp, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SCREENSHOT_RULE } from "@/lib/upload-rules";

/** Chooses one picture and shows it. The form uploads it when it is sent. */
export function ScreenshotField({ file, onChange, disabled, missing }: { file: File | null; onChange: (file: File | null) => void; disabled: boolean; /** The form was sent without a picture. */ missing: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [refused, setRefused] = useState("");
  const [preview, setPreview] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function choose(next: File) {
    if (!SCREENSHOT_RULE.accept.split(",").includes(next.type) || next.size > SCREENSHOT_RULE.maxBytes) return setRefused(`This file cannot be used. Choose a ${SCREENSHOT_RULE.label}.`);
    setRefused("");
    setPreview(URL.createObjectURL(next));
    onChange(next);
  }
  function remove() {
    setPreview("");
    onChange(null);
    input.current?.focus();
  }
  const error = refused || (missing && !file ? "Add a screenshot of your payment." : "");
  return (
    <div role="group" aria-labelledby={`${id}-label`} className="grid gap-2">
      <p id={`${id}-label`} className="text-sm font-medium">Payment screenshot<span className="text-destructive" aria-hidden="true"> *</span></p>
      <input
        ref={input} id={id} type="file" accept={SCREENSHOT_RULE.accept} disabled={disabled} className="peer sr-only" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} aria-invalid={Boolean(error)} aria-required
        onChange={(e) => {
          const next = e.target.files?.[0];
          e.target.value = ""; // so the same file can be chosen again
          if (next) choose(next);
        }}
      />
      {file && preview ? (
        <div className="flex items-center gap-3 rounded-lg border bg-background p-2.5 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local file, not yet uploaded */}
          <img src={preview} alt="" className="size-14 shrink-0 rounded-md border object-cover object-top" />
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{file.name}</span><label htmlFor={id} className="inline-flex min-h-8 cursor-pointer items-center text-sm text-primary underline underline-offset-4 dark:text-gold-text">Change</label></span>
          <Button type="button" variant="ghost" size="icon" disabled={disabled} onClick={remove} aria-label="Remove screenshot"><X aria-hidden="true" /></Button>
        </div>
      ) : (
        <label htmlFor={id} className="flex min-h-20 cursor-pointer items-center justify-center gap-3 rounded-lg border border-dashed border-input px-4 peer-aria-invalid:border-destructive py-3 text-sm transition-colors hover:border-ring hover:bg-muted peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
          <ImageUp className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span><span className="block font-medium">Add a screenshot</span><span className="block text-muted-foreground">{SCREENSHOT_RULE.label}</span></span>
        </label>
      )}
      <p id={`${id}-hint`} role={error ? "alert" : undefined} className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{error || "Show the amount, date and UTR in it. Only we can see it."}</p>
    </div>
  );
}
