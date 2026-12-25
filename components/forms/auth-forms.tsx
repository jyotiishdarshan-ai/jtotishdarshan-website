"use client";

import { MailWarning } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { adminLogin, login, register, resetPassword, sendResetCode, sendSignupCode } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { codeSchema, forgotPasswordSchema, loginSchema, newPasswordSchema, registerSchema, type RegisterInput } from "@/lib/validations/forms";
import type { ActionResult } from "@/types";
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
      <p className="mt-2 text-muted-foreground"><Link href="/forgot-password" className="text-primary underline underline-offset-4">Forgot your password?</Link></p>
    </FormProvider>
  );
}

export function AdminLoginForm() {
  const { form, submit, busy } = useActionForm({
    schema: loginSchema,
    defaults: { email: "", password: "" },
    action: adminLogin,
    onDone: ({ home }) => go(home),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <TextField name="password" label="Password" type="password" autoComplete="current-password" required />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Logging in…" : "Log in"}</Button>
      </form>
    </FormProvider>
  );
}

/** Sends the code again, at most once a minute. */
function ResendCode({ send }: { send: () => Promise<ActionResult> }) {
  const [wait, setWait] = useState(60);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setBusy(true);
    try {
      const result = await send();
      if (!result.ok) return void toast.error(result.error);
      toast.success("We sent a new code. The old one no longer works.");
      setWait(60);
    } catch {
      toast.error("We could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return <Button type="button" variant="outline" disabled={busy || wait > 0} onClick={resend}>{wait > 0 ? `Send again in ${wait}s` : "Send a new code"}</Button>;
}

function SpamNote() {
  return (
    <div className="mt-4 mb-6 flex gap-3 rounded-xl border border-primary bg-secondary p-4">
      <MailWarning className="mt-0.5 size-6 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
      <div>
        <p className="text-lg font-semibold">Email not in your inbox? Check your Spam folder</p>
        <p className="mt-1">If it is there, open it and choose “Not spam”, so our next emails reach your inbox.</p>
      </div>
    </div>
  );
}

const CodeField = () => <TextField name="code" label="Code from the email" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required />;

export function RegisterForm() {
  const next = useNext();
  const [details, setDetails] = useState<RegisterInput>({ name: "", email: "", phone: "", password: "", website: "" });
  const [codeSent, setCodeSent] = useState(false);

  if (codeSent) return <SignupCodeForm details={details} next={next} onBack={() => setCodeSent(false)} />;
  return <SignupDetailsForm defaults={details} next={next} onSent={(data) => { setDetails(data); setCodeSent(true); }} />;
}

function SignupDetailsForm({ defaults, next, onSent }: { defaults: RegisterInput; next: string; onSent: (data: RegisterInput) => void }) {
  const { form, submit, busy } = useActionForm({
    schema: registerSchema,
    defaults,
    action: sendSignupCode,
    onDone: (): void => onSent(form.getValues()),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="relative grid gap-5">
        <TextField name="name" label="Your name" autoComplete="name" required />
        <TextField name="email" label="Email" type="email" autoComplete="email" hint="We will email you a code to confirm it" required />
        <TextField name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" required />
        <TextField name="password" label="Password" type="password" autoComplete="new-password" hint="At least 8 characters" required />
        <Honeypot />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Sending code…" : "Continue"}</Button>
      </form>
      <p className="mt-6 text-muted-foreground">Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-primary underline underline-offset-4">Log in</Link></p>
    </FormProvider>
  );
}

function SignupCodeForm({ details, next, onBack }: { details: RegisterInput; next: string; onBack: () => void }) {
  const { form, submit, busy } = useActionForm({
    schema: codeSchema,
    defaults: { code: "" },
    action: ({ code }) => register({ ...details, code }),
    onDone: ({ home }) => go(next || home),
  });
  return (
    <FormProvider {...form}>
      <p role="status">We sent a 6-digit code to <strong className="break-all">{details.email}</strong>. It works for 10 minutes.</p>
      <SpamNote />
      <form onSubmit={submit} noValidate className="grid gap-5">
        <CodeField />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
      </form>
      <div className="mt-6 flex flex-wrap gap-3">
        <ResendCode send={() => sendSignupCode(details)} />
        <Button type="button" variant="ghost" onClick={onBack}>Change details</Button>
      </div>
    </FormProvider>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);

  if (codeSent) return <NewPasswordForm email={email} onBack={() => setCodeSent(false)} />;
  return <ResetEmailForm email={email} onSent={(value) => { setEmail(value); setCodeSent(true); }} />;
}

function ResetEmailForm({ email, onSent }: { email: string; onSent: (email: string) => void }) {
  const { form, submit, busy } = useActionForm({
    schema: forgotPasswordSchema,
    defaults: { email },
    action: sendResetCode,
    onDone: (): void => onSent(form.getValues("email")),
  });
  return (
    <FormProvider {...form}>
      <p className="mb-6 text-muted-foreground">Enter the email you signed up with. We will send you a code to set a new password.</p>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Sending code…" : "Send code"}</Button>
      </form>
      <p className="mt-6 text-muted-foreground">Remembered it? <Link href="/login" className="text-primary underline underline-offset-4">Log in</Link></p>
    </FormProvider>
  );
}

function NewPasswordForm({ email, onBack }: { email: string; onBack: () => void }) {
  const { form, submit, busy } = useActionForm({
    schema: newPasswordSchema,
    defaults: { code: "", password: "" },
    action: (data) => resetPassword({ ...data, email }),
    onDone: ({ home }) => go(home),
  });
  return (
    <FormProvider {...form}>
      <p role="status">If <strong className="break-all">{email}</strong> has an account, we sent it a 6-digit code. It works for 10 minutes.</p>
      <SpamNote />
      <form onSubmit={submit} noValidate className="grid gap-5">
        <CodeField />
        <TextField name="password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters" required />
        <Button type="submit" size="lg" disabled={busy}>{busy ? "Saving…" : "Set new password"}</Button>
      </form>
      <div className="mt-6 flex flex-wrap gap-3">
        <ResendCode send={() => sendResetCode({ email })} />
        <Button type="button" variant="ghost" onClick={onBack}>Use another email</Button>
      </div>
    </FormProvider>
  );
}
