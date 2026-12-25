"use client";

import { LoaderCircle, MailWarning } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { adminLogin, login, register, resetPassword, sendResetCode, sendSignupCode } from "@/actions/account";
import { Button } from "@/components/ui/button";
import { codeSchema, forgotPasswordSchema, loginSchema, newPasswordSchema, registerSchema, type RegisterInput } from "@/lib/validations/forms";
import type { ActionResult } from "@/types";
import { AuthHeading } from "./auth-heading";
import { FormError, Honeypot, PasswordField, TextField } from "./fields";
import { useActionForm } from "./use-action-form";

/** Only paths on this site are followed, so a crafted link cannot send people elsewhere after login. */
function useNext() {
  const next = useSearchParams().get("next") ?? "";
  return /^\/(?![/\\])/.test(next) ? next : "";
}
// A full page load, so every cached screen picks up the new session.
const go = (path: string) => window.location.assign(path);

const textLink = "font-medium text-primary underline underline-offset-4 dark:text-gold-text";
const formClass = "relative grid gap-5 [&_input]:h-12 [&_input]:text-base";

/** The dark theme's primary is a pale tint, so the main action uses gold there, like the header. */
function SubmitButton({ busy, busyLabel, children }: { busy: boolean; busyLabel: string; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" disabled={busy} className="w-full dark:bg-gold dark:text-gold-foreground dark:hover:bg-gold/90">
      {busy ? <><LoaderCircle className="animate-spin" aria-hidden="true" /> {busyLabel}</> : children}
    </Button>
  );
}

function SwitchPage({ text, href, label }: { text: string; href: string; label: string }) {
  return <p className="mt-7 border-t pt-6 text-center text-muted-foreground">{text} <Link href={href} className={textLink}>{label}</Link></p>;
}

export function LoginForm() {
  const next = useNext();
  const { form, submit, busy } = useActionForm({
    inlineErrors: true,
    schema: loginSchema,
    defaults: { email: "", password: "" },
    action: login,
    onDone: ({ home }) => go(next || home),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className={formClass}>
        <FormError />
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <PasswordField name="password" label="Password" autoComplete="current-password" required />
        <Link href="/forgot-password" className={`-my-2 justify-self-end py-1 text-sm ${textLink}`}>Forgot your password?</Link>
        <SubmitButton busy={busy} busyLabel="Logging in…">Log in</SubmitButton>
      </form>
      <SwitchPage text="New here?" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} label="Create an account" />
    </FormProvider>
  );
}

export function AdminLoginForm() {
  const { form, submit, busy } = useActionForm({
    inlineErrors: true,
    schema: loginSchema,
    defaults: { email: "", password: "" },
    action: adminLogin,
    onDone: ({ home }) => go(home),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className={formClass}>
        <FormError />
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <PasswordField name="password" label="Password" autoComplete="current-password" required />
        <SubmitButton busy={busy} busyLabel="Logging in…">Log in</SubmitButton>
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
    <div className="mb-6 flex gap-3 rounded-xl border border-primary bg-secondary p-4 dark:border-gold">
      <MailWarning className="mt-0.5 size-6 shrink-0 text-primary dark:text-gold-text" strokeWidth={1.75} aria-hidden="true" />
      <div>
        <p className="text-lg font-semibold">Email not in your inbox? Check your Spam folder</p>
        <p className="mt-1">If it is there, open it and choose “Not spam”, so our next emails reach your inbox.</p>
      </div>
    </div>
  );
}

const CodeField = () => <TextField name="code" label="Code from the email" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required className="[&_input]:text-center [&_input]:text-xl [&_input]:font-semibold [&_input]:tracking-[0.4em]" />;

export function RegisterForm() {
  const next = useNext();
  const [details, setDetails] = useState<RegisterInput>({ name: "", email: "", phone: "", password: "", website: "" });
  const [codeSent, setCodeSent] = useState(false);

  if (codeSent) return <SignupCodeForm details={details} next={next} onBack={() => setCodeSent(false)} />;
  return <SignupDetailsForm defaults={details} next={next} onSent={(data) => { setDetails(data); setCodeSent(true); }} />;
}

function SignupDetailsForm({ defaults, next, onSent }: { defaults: RegisterInput; next: string; onSent: (data: RegisterInput) => void }) {
  const { form, submit, busy } = useActionForm({
    inlineErrors: true,
    schema: registerSchema,
    defaults,
    action: sendSignupCode,
    onDone: (): void => onSent(form.getValues()),
  });
  return (
    <FormProvider {...form}>
      <AuthHeading title="Create an account" step="Step 1 of 2">You need one to open your lessons and save your progress.</AuthHeading>
      <form onSubmit={submit} noValidate className={formClass}>
        <FormError />
        <TextField name="name" label="Your name" autoComplete="name" required />
        <TextField name="email" label="Email" type="email" autoComplete="email" hint="We will email you a code to confirm it" required />
        <TextField name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" required />
        <PasswordField name="password" label="Password" autoComplete="new-password" hint="At least 8 characters" required />
        <Honeypot />
        <SubmitButton busy={busy} busyLabel="Sending code…">Continue</SubmitButton>
      </form>
      <SwitchPage text="Already have an account?" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} label="Log in" />
    </FormProvider>
  );
}

function SignupCodeForm({ details, next, onBack }: { details: RegisterInput; next: string; onBack: () => void }) {
  const { form, submit, busy } = useActionForm({
    inlineErrors: true,
    schema: codeSchema,
    defaults: { code: "" },
    action: ({ code }) => register({ ...details, code }),
    onDone: ({ home }) => go(next || home),
  });
  return (
    <FormProvider {...form}>
      <AuthHeading title="Check your email" step="Step 2 of 2">
        <p role="status">We sent a 6-digit code to <strong className="break-all text-foreground">{details.email}</strong>. It works for 10 minutes.</p>
      </AuthHeading>
      <SpamNote />
      <form onSubmit={submit} noValidate className={formClass}>
        <FormError />
        <CodeField />
        <SubmitButton busy={busy} busyLabel="Creating account…">Create account</SubmitButton>
      </form>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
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
    inlineErrors: true,
    schema: forgotPasswordSchema,
    defaults: { email },
    action: sendResetCode,
    onDone: (): void => onSent(form.getValues("email")),
  });
  return (
    <FormProvider {...form}>
      <AuthHeading title="Forgot password" step="Step 1 of 2">Enter the email you signed up with. We will send you a code to set a new password.</AuthHeading>
      <form onSubmit={submit} noValidate className={formClass}>
        <FormError />
        <TextField name="email" label="Email" type="email" autoComplete="email" required />
        <SubmitButton busy={busy} busyLabel="Sending code…">Send code</SubmitButton>
      </form>
      <SwitchPage text="Remembered it?" href="/login" label="Log in" />
    </FormProvider>
  );
}

function NewPasswordForm({ email, onBack }: { email: string; onBack: () => void }) {
  const { form, submit, busy } = useActionForm({
    inlineErrors: true,
    schema: newPasswordSchema,
    defaults: { code: "", password: "" },
    action: (data) => resetPassword({ ...data, email }),
    onDone: ({ home }) => go(home),
  });
  return (
    <FormProvider {...form}>
      <AuthHeading title="Set a new password" step="Step 2 of 2">
        <p role="status">If <strong className="break-all text-foreground">{email}</strong> has an account, we sent it a 6-digit code. It works for 10 minutes.</p>
      </AuthHeading>
      <SpamNote />
      <form onSubmit={submit} noValidate className={formClass}>
        <FormError />
        <CodeField />
        <PasswordField name="password" label="New password" autoComplete="new-password" hint="At least 8 characters" required />
        <SubmitButton busy={busy} busyLabel="Saving…">Set new password</SubmitButton>
      </form>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ResendCode send={() => sendResetCode({ email })} />
        <Button type="button" variant="ghost" onClick={onBack}>Use another email</Button>
      </div>
    </FormProvider>
  );
}
