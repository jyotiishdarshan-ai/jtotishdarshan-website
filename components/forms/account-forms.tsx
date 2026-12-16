"use client";

import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { changePassword, updateProfile } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { changePasswordSchema, profileSchema } from "@/lib/validations/forms";
import { TextField } from "./fields";
import { useActionForm } from "./use-action-form";

export function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const { form, submit, busy } = useActionForm({ schema: profileSchema, defaults: { name, phone }, action: updateProfile, onDone: (_, m) => void toast.success(m) });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <TextField name="name" label="Name" autoComplete="name" required />
        <TextField name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" required />
        <Button type="submit" disabled={busy} className="w-fit">{busy ? "Saving…" : "Save profile"}</Button>
      </form>
    </FormProvider>
  );
}

export function PasswordForm() {
  const { form, submit, busy } = useActionForm({
    schema: changePasswordSchema,
    defaults: { current: "", password: "" },
    action: changePassword,
    onDone: (_, m) => { toast.success(m); form.reset(); },
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <TextField name="current" label="Current password" type="password" autoComplete="current-password" required />
        <TextField name="password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters" required />
        <Button type="submit" disabled={busy} className="w-fit">{busy ? "Saving…" : "Change password"}</Button>
      </form>
    </FormProvider>
  );
}
