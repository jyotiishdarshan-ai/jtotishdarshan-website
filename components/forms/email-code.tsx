"use client";

import { MailWarning } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/types";
import { TextField } from "./fields";

/** Sends the code again, at most once a minute. */
export function ResendCode({ send }: { send: () => Promise<ActionResult> }) {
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

export function SpamNote() {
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

export const CodeField = () => <TextField name="code" label="Code from the email" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required className="[&_input]:text-center [&_input]:text-xl [&_input]:font-semibold [&_input]:tracking-[0.4em]" />;
