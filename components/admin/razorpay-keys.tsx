"use client";

import { CircleAlert, CircleCheck, KeyRound, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { removeRazorpayKeys, saveRazorpayKeys } from "@/actions/admin/settings";
import { FormError, PasswordField, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { RazorpayStatus } from "@/lib/razorpay-keys";
import { razorpayKeysSchema } from "@/lib/validations/settings";
import { Confirm } from "./confirm";
import { CopyButton } from "./copy-button";
import { useRun } from "./use-run";

export type RazorpayInfo = RazorpayStatus & { webhookUrl: string };

function KeysForm({ status, onDone }: { status: RazorpayInfo; onDone: () => void }) {
  const { form, submit, busy } = useActionForm({
    schema: razorpayKeysSchema,
    defaults: { keyId: status.source === "admin" ? status.keyId : "", keySecret: "", webhookSecret: "" },
    action: saveRazorpayKeys,
    onDone: (_, message) => {
      toast.success(message);
      onDone();
    },
    inlineErrors: true,
  });
  return (
    <FormProvider {...form}>
      {/* This window sits inside the settings form, so its own submit must not reach that one. */}
      <form noValidate autoComplete="off" onSubmit={(e) => { e.stopPropagation(); void submit(e); }} className="grid gap-5">
        <TextField name="keyId" label="Key ID" required placeholder="rzp_live_..." autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <PasswordField name="keySecret" label="Key secret" required autoComplete="new-password" hint="Razorpay shows it once, when you create the key." />
        <PasswordField name="webhookSecret" label="Webhook secret (optional)" autoComplete="new-password" hint={status.source === "admin" && status.webhook ? "Saved. Leave empty to keep it." : "The secret you typed when adding the webhook in Razorpay."} />
        <FormError />
        <Button type="submit" disabled={busy}>{busy ? "Checking with Razorpay…" : "Check and save"}</Button>
      </form>
    </FormProvider>
  );
}

/** Connects Razorpay from Settings. The secrets go in, but are never shown again. */
export function RazorpayKeys({ status }: { status: RazorpayInfo }) {
  const router = useRouter();
  const { busy, run } = useRun();
  const [open, setOpen] = useState(false);
  const connected = status.source !== null;
  return (
    <div className="grid gap-4 rounded-xl border bg-card p-4 sm:col-span-2 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          {connected ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" /> : <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />}
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-medium">{connected ? "Razorpay is connected" : "Razorpay is not connected yet"}{status.test && <Badge variant="secondary">Test mode</Badge>}</p>
            <p className="text-sm wrap-anywhere text-muted-foreground">{connected ? `Key ID: ${status.keyId}${status.source === "server" ? " (from the server's environment variables)" : ""}` : "Add the keys from your Razorpay dashboard, under Account & Settings, API keys."}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button type="button" variant={connected ? "outline" : "default"} size="sm"><KeyRound /> {connected ? "Change keys" : "Add keys"}</Button></DialogTrigger>
            <DialogContent>
              <div className="pr-8">
                <DialogTitle className="text-xl">Razorpay keys</DialogTitle>
                <DialogDescription className="mt-1.5">We check them with Razorpay, then store them encrypted. Start with test keys if you want to try it without real money.</DialogDescription>
              </div>
              <KeysForm status={status} onDone={() => { setOpen(false); router.refresh(); }} />
            </DialogContent>
          </Dialog>
          {status.source === "admin" && (
            <Confirm title="Remove the Razorpay keys?" text="Online payment stops at once. Buyers are sent to WhatsApp until you add keys again." action="Remove" onConfirm={() => run(removeRazorpayKeys, () => router.refresh())}>
              <Button type="button" variant="ghost" size="icon-sm" disabled={busy} aria-label="Remove the keys"><Trash2 /></Button>
            </Confirm>
          )}
        </div>
      </div>
      {status.test && <p className="text-sm text-amber-700 dark:text-amber-400">With test keys no real money is taken. Change to live keys before you sell.</p>}
      {connected && (
        <div className="border-t pt-4 text-sm">
          <p className="font-medium">{status.webhook ? "Webhook secret saved" : "Add a webhook (recommended)"}</p>
          <p className="mt-1 text-muted-foreground">It confirms a payment even if the buyer closes the page too early. In Razorpay, add this address with the events payment.captured and order.paid, and turn on automatic capture.</p>
          <p className="mt-2 flex items-center gap-1 rounded-lg border bg-background py-1 pr-1 pl-3"><span className="min-w-0 flex-1 break-all select-all">{status.webhookUrl}</span><CopyButton text={status.webhookUrl} label="Copy the webhook address" done="Address copied" /></p>
        </div>
      )}
    </div>
  );
}
