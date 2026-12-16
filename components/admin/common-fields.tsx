"use client";

import { useId, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { FieldShell, TextareaField, TextField, useField } from "@/components/forms/fields";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/format";
import { FormSection } from "./editor-shell";
import { MediaField } from "./media-field";
import { RepeatField } from "./repeat-field";

/** The slug follows the title until it is edited by hand. Existing slugs never change by themselves. */
export function TitleAndSlug({ title = "title", label = "Title", prefix, isNew }: { title?: string; label?: string; prefix: string; isNew: boolean }) {
  const { setValue, getValues } = useFormContext();
  const [auto, setAuto] = useState(isNew);
  const id = useId();
  const { field, error } = useField(title);
  return (
    <>
      <FieldShell id={id} label={label} required error={error?.message} className="sm:col-span-2">
        <Input id={id} {...field} aria-invalid={Boolean(error)} onChange={(e) => { field.onChange(e); if (auto) setValue("slug", slugify(e.target.value), { shouldDirty: true }); }} />
      </FieldShell>
      <TextField name="slug" label="URL slug" required className="sm:col-span-2" onInput={() => setAuto(false)}
        hint={isNew ? `The page address: ${prefix}your-slug. For a Hindi title, type the slug in English letters.` : `The page address: ${prefix}${getValues("slug")}. Changing it breaks old links.`} />
    </>
  );
}

export function SeoSection({ fallbackTitle = "title" }: { fallbackTitle?: string }) {
  const [title, seo] = useWatch({ name: [fallbackTitle, "seo"] }) as [string, { title: string; description: string } | undefined];
  return (
    <FormSection title="Search engines and sharing" hint="Optional. Empty fields use the title, short description and main image.">
      <TextField name="seo.title" label="Meta title" hint={`${(seo?.title || title || "").length} characters. Around 60 shows in full on Google.`} className="sm:col-span-2" />
      <TextareaField name="seo.description" label="Meta description" rows={3} hint={`${seo?.description?.length ?? 0} characters. Around 155 shows in full.`} className="sm:col-span-2" />
      <MediaField name="seo.ogImage" label="Image for WhatsApp and social sharing" aspect={1.9} className="sm:col-span-2" />
    </FormSection>
  );
}

export function FaqRepeat() {
  return (
    <RepeatField name="faqs" label="Questions and answers" item="question" addLabel="Add question" blank={() => ({ question: "", answer: "" })} className="sm:col-span-2">
      {(path) => (<><TextField name={`${path}.question`} label="Question" /><TextareaField name={`${path}.answer`} label="Answer" rows={2} /></>)}
    </RepeatField>
  );
}

/** Typed as a comma-separated line, stored as a list. */
export function TagsField() {
  const id = useId();
  const { field, error } = useField("tags");
  const [text, setText] = useState(((field.value as string[]) ?? []).join(", "));
  return (
    <FieldShell id={id} label="Tags" hint="Separate with commas" error={error?.message}>
      <Input id={id} value={text} onBlur={field.onBlur} onChange={(e) => { setText(e.target.value); field.onChange([...new Set(e.target.value.split(",").map((t) => t.trim()).filter(Boolean))]); }} />
    </FieldShell>
  );
}

/** Shows and edits local time, stores an ISO date. */
export function DateTimeField({ name, label, hint }: { name: string; label: string; hint?: string }) {
  const id = useId();
  const { field, error } = useField(name);
  const date = field.value ? new Date(field.value) : null;
  const local = date ? new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";
  return (
    <FieldShell id={id} label={label} hint={hint} error={error?.message}>
      <Input id={id} type="datetime-local" value={local} onBlur={field.onBlur} onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value).toISOString() : "")} />
    </FieldShell>
  );
}
