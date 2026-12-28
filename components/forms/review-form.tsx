"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { submitReview } from "@/actions/learning";
import { Button } from "@/components/ui/button";
import { reviewSchema } from "@/lib/validations/forms";
import { TextareaField, useField } from "./fields";
import { useActionForm } from "./use-action-form";

function RatingField() {
  const { field, error } = useField("rating");
  return (
    <fieldset>
      <legend className="text-sm font-medium">Your rating</legend>
      <div className="-ml-2 flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-lg has-focus-visible:ring-3 has-focus-visible:ring-ring">
            <input type="radio" name="rating" value={n} checked={field.value === n} onChange={() => field.onChange(n)} className="sr-only" />
            <span className="sr-only">{n} out of 5</span>
            <Star className="size-6 text-gold-text" fill={n <= field.value ? "currentColor" : "none"} aria-hidden="true" />
          </label>
        ))}
      </div>
      {error && <p className="text-sm text-destructive">{error.message}</p>}
    </fieldset>
  );
}

export function ReviewForm({ courseId }: { courseId: string }) {
  const [sent, setSent] = useState("");
  const { form, submit, busy } = useActionForm({
    schema: reviewSchema,
    defaults: { course: courseId, rating: 0, quote: "" },
    action: submitReview,
    onDone: (_, message) => setSent(message ?? "Thank you."),
  });
  return (
    <section className="mt-12 rounded-xl border bg-card p-6">
      <h2 className="text-2xl">How is the course going?</h2>
      {sent ? <p role="status" className="mt-2">{sent}</p> : (
        <FormProvider {...form}>
          <form onSubmit={submit} noValidate className="mt-4 grid gap-4">
            <RatingField />
            <TextareaField name="quote" label="Your review" required rows={3} />
            <Button type="submit" variant="cta" disabled={busy} className="w-full sm:w-fit">{busy ? "Sending…" : "Send review"}</Button>
          </form>
        </FormProvider>
      )}
    </section>
  );
}
