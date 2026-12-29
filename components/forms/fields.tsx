"use client";

import { CircleAlert, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { useController, useFormContext, type FieldError } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Base = { name: string; label: string; hint?: ReactNode; required?: boolean; className?: string };

export function useField(name: string) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  return { field, error: fieldState.error as FieldError | undefined };
}

/** Label, hint and error around any control, linked for screen readers. */
export function FieldShell({ id, label, hint, required, error, className, children }: Omit<Base, "name"> & { id: string; error?: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id}>
        <span>
          {label}
          {required && <span className="text-destructive" aria-hidden="true"> *</span>}
        </span>
      </Label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

const aria = (id: string, hint: unknown, error: unknown, required?: boolean) => ({
  "aria-invalid": Boolean(error),
  "aria-required": required || undefined,
  "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});

export function TextField({ name, label, hint, required, className, ...props }: Base & Omit<ComponentProps<"input">, "name">) {
  const id = useId();
  const { field, error } = useField(name);
  return (
    <FieldShell {...{ id, label, hint, required, className }} error={error?.message}>
      <Input id={id} {...props} {...field} value={field.value ?? ""} {...aria(id, hint, error, required)} />
    </FieldShell>
  );
}

/** A password box with a button to show what was typed. */
export function PasswordField({ name, label, hint, required, className, ...props }: Base & Omit<ComponentProps<"input">, "name" | "type">) {
  const id = useId();
  const { field, error } = useField(name);
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <FieldShell {...{ id, label, hint, required, className }} error={error?.message}>
      <div className="relative">
        <Input id={id} {...props} {...field} type={visible ? "text" : "password"} autoCapitalize="none" spellCheck={false} value={field.value ?? ""} {...aria(id, hint, error, required)} className="pr-12" />
        <button
          type="button" aria-label={visible ? "Hide password" : "Show password"} aria-controls={id} onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Icon className="size-5" aria-hidden="true" />
        </button>
      </div>
    </FieldShell>
  );
}

/** The server's answer when a form uses `inlineErrors`. */
export function FormError() {
  const message = useFormContext().formState.errors.root?.message;
  if (!message) return null;
  return (
    <p role="alert" className="flex gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
      <CircleAlert className="mt-px size-4.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

export function TextareaField({ name, label, hint, required, className, rows = 4 }: Base & { rows?: number }) {
  const id = useId();
  const { field, error } = useField(name);
  return (
    <FieldShell {...{ id, label, hint, required, className }} error={error?.message}>
      <Textarea id={id} rows={rows} {...field} value={field.value ?? ""} {...aria(id, hint, error, required)} />
    </FieldShell>
  );
}

/** Empty becomes null when `nullable`, otherwise 0. */
export function NumberField({ name, label, hint, required, className, nullable, min = 0, step }: Base & { nullable?: boolean; min?: number; step?: number | "any" }) {
  const id = useId();
  const { field, error } = useField(name);
  return (
    <FieldShell {...{ id, label, hint, required, className }} error={error?.message}>
      <Input
        id={id} type="number" inputMode="decimal" min={min} step={step ?? "any"} ref={field.ref} name={field.name} onBlur={field.onBlur}
        value={field.value ?? ""}
        onChange={(e) => field.onChange(e.target.value === "" ? (nullable ? null : 0) : Number(e.target.value))}
        onFocus={(e) => e.target.select()}
        {...aria(id, hint, error, required)}
      />
    </FieldShell>
  );
}

export type Option = { value: string; label: string };
const NONE = "__none";

export function SelectField({ name, label, hint, required, className, options, placeholder = "Choose one", emptyLabel, emptyValue = null, numeric }: Base & { options: readonly (Option | string)[]; placeholder?: string; emptyLabel?: string; emptyValue?: null | ""; /** Stores a number instead of text. */ numeric?: boolean }) {
  const id = useId();
  const { field, error } = useField(name);
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <FieldShell {...{ id, label, hint, required, className }} error={error?.message}>
      <Select value={String(field.value || (emptyLabel ? NONE : ""))} onValueChange={(v) => field.onChange(v === NONE ? emptyValue : numeric ? Number(v) : v)}>
        <SelectTrigger id={id} ref={field.ref} onBlur={field.onBlur} {...aria(id, hint, error, required)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {emptyLabel && <SelectItem value={NONE}>{emptyLabel}</SelectItem>}
          {items.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </FieldShell>
  );
}

export function SwitchField({ name, label, hint, className }: Base) {
  const id = useId();
  const { field } = useField(name);
  return (
    <div className={cn("flex items-start justify-between gap-4 rounded-lg border bg-card p-4", className)}>
      <div className="grid gap-1.5">
        <Label htmlFor={id}>{label}</Label>
        {hint && <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      <Switch id={id} ref={field.ref} checked={Boolean(field.value)} onCheckedChange={field.onChange} aria-describedby={hint ? `${id}-hint` : undefined} />
    </div>
  );
}

/** A growing list of single-line texts (learning outcomes, requirements, benefits). */
export function ListField({ name, label, hint, className, addLabel = "Add a line" }: Base & { addLabel?: string }) {
  const { formState, getFieldState } = useFormContext();
  const { field } = useField(name);
  const values: string[] = field.value ?? [];
  const set = (next: string[]) => field.onChange(next);
  return (
    <fieldset className={cn("grid content-start gap-2", className)}>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      {values.map((value, i) => {
        const error = getFieldState(`${name}.${i}`, formState).error?.message;
        return (
          <div key={i}>
            <div className="flex gap-2">
              <Input
                aria-label={`${label}, line ${i + 1}`} aria-invalid={Boolean(error)} value={value}
                onChange={(e) => set(values.map((v, j) => (j === i ? e.target.value : v)))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    set([...values.slice(0, i + 1), "", ...values.slice(i + 1)]);
                  }
                }}
              />
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove line ${i + 1}`} onClick={() => set(values.filter((_, j) => j !== i))}>
                <Trash2 />
              </Button>
            </div>
            {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => set([...values, ""])}>
        <Plus /> {addLabel}
      </Button>
    </fieldset>
  );
}

/** Hidden from people. Bots fill it in and are dropped on the server. */
export function Honeypot() {
  const { register } = useFormContext();
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
      </label>
    </div>
  );
}
