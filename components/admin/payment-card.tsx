"use client";

import { Check, Copy, ExternalLink, ImageOff, Mail, Phone, X, ZoomIn } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { approvePayment, rejectPayment } from "@/actions/admin/people";
import { TextareaField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { rejectSchema } from "@/lib/validations/forms";
import type { ActionResult } from "@/types";
import { useRun } from "./use-run";

export type PaymentRow = {
  id: string; student: string; name: string; email: string; phone: string; whatsapp: string; course: string; /** "Month 2", or "Full course". */ months: string; amount: string; utr: string;
  /** Signed links to the student's picture of the payment. */
  screenshot: { full: string; preview: string } | null;
  status: "pending" | "approved" | "rejected"; reason: string; when: string; reviewed: string;
};

export function RejectForm({ utr, label, reject, onClose }: { utr: string; label: string; reject: (input: { reason: string }) => Promise<ActionResult>; onClose: () => void }) {
  const { form, submit, busy } = useActionForm({
    schema: rejectSchema,
    defaults: { reason: utr ? "We could not find this UTR in our account. Please check the number and send it again." : "We could not find this payment in our account. Please check the screenshot and send it again, with the UTR if you can." },
    action: reject,
    onDone: (_, message) => void toast.success(message),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 border-t p-4 sm:p-5">
        <TextareaField name="reason" label={label} required rows={3} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Rejecting…" : "Reject payment"}</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </FormProvider>
  );
}

/** A small preview that opens the whole picture next to what it should show. */
export function Screenshot({ payment: p }: { payment: Pick<PaymentRow, "name" | "amount" | "utr" | "screenshot"> }) {
  const frame = "h-28 w-22 shrink-0 overflow-hidden rounded-lg border bg-muted sm:h-44 sm:w-35";
  if (!p.screenshot) return <div className={`${frame} grid place-content-center justify-items-center gap-1.5 p-2 text-center text-xs text-muted-foreground`}><ImageOff className="size-5" aria-hidden="true" />No screenshot</div>;
  return (
    <Dialog>
      <DialogTrigger className={`${frame} group relative cursor-zoom-in outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50`} aria-label={`View the payment screenshot from ${p.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- already a small Cloudinary thumbnail behind a signed link */}
        <img src={p.screenshot.preview} alt="" loading="lazy" className="size-full object-cover object-top" />
        <span className="absolute right-1.5 bottom-1.5 grid size-7 place-items-center rounded-md border bg-card text-foreground"><ZoomIn className="size-4" aria-hidden="true" /></span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <div className="pr-8">
          <DialogTitle className="text-xl">Payment screenshot</DialogTitle>
          <DialogDescription className="mt-1.5 break-words">It should show {p.amount}{p.utr && <> and UTR <span className="font-medium text-foreground">{p.utr}</span></>}, sent by {p.name}.</DialogDescription>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed link */}
        <img src={p.screenshot.full} alt={`Payment screenshot from ${p.name}`} className="mx-auto max-h-[65dvh] max-w-full rounded-lg border object-contain" />
        <Button asChild variant="outline" className="justify-self-center"><a href={p.screenshot.full} target="_blank" rel="noopener noreferrer"><ExternalLink /> Open in a new tab</a></Button>
      </DialogContent>
    </Dialog>
  );
}

export const Detail = ({ label, className, children }: { label: string; className?: string; children: ReactNode }) => (
  <div className={className}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-0.5 break-words">{children}</dd></div>
);

export function PaymentCard({ payment: p }: { payment: PaymentRow }) {
  const { busy, run } = useRun();
  const [rejecting, setRejecting] = useState(false);
  const copy = () => navigator.clipboard.writeText(p.utr).then(() => toast.success("UTR copied"), () => toast.error("Could not copy. Select the number instead."));
  return (
    <article className="overflow-hidden rounded-xl border bg-card" aria-busy={busy}>
      <div className="flex gap-4 p-4 sm:gap-6 sm:p-5">
        <Screenshot payment={p} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <div className="min-w-0">
              <h2 className="flex flex-wrap items-center gap-2 font-sans text-lg font-semibold">
                <Link href={`/jyotish-admin/students/${p.student}`} className="underline-offset-4 hover:underline">{p.name}</Link>
                {p.status === "approved" && <Badge variant="secondary">Approved</Badge>}
                {p.status === "rejected" && <Badge variant="destructive">Rejected</Badge>}
              </h2>
              <p className="text-muted-foreground">{p.course}</p>
              <p className="text-sm font-medium">{p.months}</p>
            </div>
            <p className="font-sans text-2xl font-semibold tabular-nums">{p.amount}</p>
          </div>
          <Details payment={p} onCopy={() => void copy()} className="mt-4 border-t pt-4 max-sm:hidden" />
        </div>
      </div>
      <Details payment={p} onCopy={() => void copy()} className="border-t p-4 sm:hidden" />
      {rejecting && p.status === "pending" ? <RejectForm utr={p.utr} label="Why? The student will see this" reject={(data) => rejectPayment(p.id, data)} onClose={() => setRejecting(false)} /> : (
        <div className="flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-3 sm:px-5">
          {p.phone && <Button asChild size="sm" variant="outline"><a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}><Phone /> Call</a></Button>}
          {p.whatsapp && <Button asChild size="sm" variant="outline"><a href={p.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a></Button>}
          {p.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${p.email}`}><Mail /> Email</a></Button>}
          {p.status === "pending" && (
            <div className="flex gap-2 max-sm:w-full sm:ml-auto">
              <Button type="button" variant="outline" disabled={busy} onClick={() => setRejecting(true)} className="max-sm:flex-1"><X /> Reject</Button>
              <Button type="button" disabled={busy} onClick={() => run(() => approvePayment(p.id))} className="max-sm:flex-1"><Check /> {busy ? "Approving…" : "Approve"}</Button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** Drawn beside the picture on wide screens and below it on phones. */
function Details({ payment: p, onCopy, className }: { payment: PaymentRow; onCopy: () => void; className: string }) {
  return (
    <dl className={`grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3 ${className}`}>
      <Detail label="UTR or transaction ID">
        {p.utr ? <span className="flex items-center gap-1"><span className="min-w-0 font-semibold tracking-wide break-all tabular-nums select-all">{p.utr}</span><Button type="button" variant="ghost" size="icon-sm" onClick={onCopy} aria-label={`Copy UTR ${p.utr}`}><Copy /></Button></span> : <span className="text-muted-foreground">Not given</span>}
      </Detail>
      <Detail label="Sent">{p.when}</Detail>
      {p.reviewed && <Detail label={p.status === "approved" ? "Approved" : "Rejected"}>{p.reviewed}</Detail>}
      <Detail label="Phone">{p.phone || <span className="text-muted-foreground">Not given</span>}</Detail>
      <Detail label="Email"><span className="break-all">{p.email}</span></Detail>
      {p.status === "rejected" && p.reason && <Detail label="Reason the student saw" className="sm:col-span-full">{p.reason}</Detail>}
    </dl>
  );
}
