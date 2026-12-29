"use client";

import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { changePassword, updateProfile } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { changePasswordSchema, profileSchema } from "@/lib/validations/forms";
import { PasswordField, TextField } from "./fields";
import { useActionForm } from "./use-action-form";

export function ProfileForm({ name, phone, className }: { name: string; phone: string; className?: string }) {
  const { form, submit, busy } = useActionForm({ schema: profileSchema, defaults: { name, phone }, action: updateProfile, onDone: (_, m) => void toast.success(m) });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className={cn("grid gap-5", className)}>
        <TextField name="name" label="Name" autoComplete="name" required />
        <TextField name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" required />
        <Button type="submit" variant="cta" disabled={busy} className="col-span-full w-full sm:w-fit">{busy ? "Saving…" : "Save profile"}</Button>
      </form>
    </FormProvider>
  );
}

export function PasswordForm({ className }: { className?: string }) {
  const { form, submit, busy } = useActionForm({
    schema: changePasswordSchema,
    defaults: { current: "", password: "" },
    action: changePassword,
    onDone: (_, m) => { toast.success(m); form.reset(); },
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className={cn("grid gap-5", className)}>
        <PasswordField name="current" label="Current password" autoComplete="current-password" required />
        <PasswordField name="password" label="New password" autoComplete="new-password" hint="At least 8 characters" required />
        <Button type="submit" variant="cta" disabled={busy} className="col-span-full w-full sm:w-fit">{busy ? "Saving…" : "Change password"}</Button>
      </form>
    </FormProvider>
  );
}
