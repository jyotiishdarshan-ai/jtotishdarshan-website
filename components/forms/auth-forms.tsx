"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormProvider } from "react-hook-form";
import { login, register } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { loginSchema, registerSchema } from "@/lib/validations/forms";
import { Honeypot, TextField } from "./fields";
import { useActionForm } from "./use-action-form";

/** Only paths on this site are followed, so a crafted link cannot send people elsewhere after login. */
function useNext() {
  const next = useSearchParams().get("next") ?? "";
  return /^\/(?![/\\])/.test(next) ? next : "";
}
// A full page load, so every cached screen picks up the new session.
const go = (path: string) => window.location.assign(path);

export function LoginForm() {
  const next = useNext();
  const { form, submit, busy } = useActionForm({
    schema: loginSchema,
    defaults: { email: "", password: "" },
    action: login,
    onDone: ({ home }) => go(next || home),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <TextField name="password" label="Password" type="password" autoComplete="current-password" required />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Logging in…" : "Log in"}</Button>
      </form>
      <p className="mt-6 text-muted-foreground">New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-primary underline underline-offset-4">Create an account</Link></p>
      <p className="mt-2 text-muted-foreground">Forgot your password? <Link href="/contact" className="text-primary underline underline-offset-4">Message us</Link> and we will reset it.</p>
    </FormProvider>
  );
}

export function RegisterForm() {
  const next = useNext();
  const { form, submit, busy } = useActionForm({
    schema: registerSchema,
    defaults: { name: "", email: "", phone: "", password: "", website: "" },
    action: register,
    onDone: ({ home }) => go(next || home),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="relative grid gap-5">
        <TextField name="name" label="Your name" autoComplete="name" required />
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <TextField name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" required />
        <TextField name="password" label="Password" type="password" autoComplete="new-password" hint="At least 8 characters" required />
        <Honeypot />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="mt-6 text-muted-foreground">Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-primary underline underline-offset-4">Log in</Link></p>
    </FormProvider>
  );
}
