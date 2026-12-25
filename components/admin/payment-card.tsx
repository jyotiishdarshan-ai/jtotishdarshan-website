"use client";

import { Check, Copy, Phone, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { approvePayment, rejectPayment } from "@/actions/admin/people";
import { TextareaField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { rejectSchema } from "@/lib/validations/forms";
import { useRun } from "./use-run";

export type PaymentRow = {
  id: string; student: string; name: string; email: string; phone: string; whatsapp: string; course: string; amount: string; utr: string;
  status: "pending" | "approved" | "rejected"; reason: string; when: string; reviewed: string;
};

function RejectForm({ payment, onClose }: { payment: PaymentRow; onClose: () => void }) {
  const { form, submit, busy } = useActionForm({
    schema: rejectSchema,
    defaults: { reason: "We could not find this UTR in our account. Please check the number and send it again." },
    action: (data) => rejectPayment(payment.id, data),
    onDone: (_, message) => void toast.success(message),
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="mt-4 grid gap-4 border-t pt-4">
        <TextareaField name="reason" label="Why? The student will see this" required rows={3} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="destructive" disabled={busy}>{busy ? "Rejecting…" : "Reject payment"}</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </FormProvider>
  );
}

export function PaymentCard({ payment: p }: { payment: PaymentRow }) {
  const { busy, run } = useRun();
  const [rejecting, setRejecting] = useState(false);
  const copy = () => navigator.clipboard.writeText(p.utr).then(() => toast.success("UTR copied"), () => toast.error("Could not copy. Select the number instead."));
  return (
    <article className="rounded-xl border bg-card p-4 sm:p-5" aria-busy={busy}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 font-sans text-lg font-semibold">
            <Link href={`/jyotish-admin/students/${p.student}`} className="underline-offset-4 hover:underline">{p.name}</Link>
            {p.status === "approved" && <Badge variant="secondary">Approved</Badge>}
            {p.status === "rejected" && <Badge variant="destructive">Rejected</Badge>}
          </h2>
          <p className="text-muted-foreground">{p.course}</p>
          <p className="text-sm text-muted-foreground">Sent {p.when}{p.reviewed && `, reviewed ${p.reviewed}`}</p>
        </div>
        <p className="font-heading text-3xl font-semibold">{p.amount}</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-muted py-1.5 pr-1.5 pl-4">
        <span className="text-sm text-muted-foreground">UTR</span>
        <span className="min-w-0 flex-1 font-mono text-lg font-semibold tracking-wide break-all select-all">{p.utr}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => void copy()} aria-label={`Copy UTR ${p.utr}`}><Copy /> Copy</Button>
      </div>
      {p.status === "rejected" && p.reason && <p className="mt-3 break-words"><span className="text-muted-foreground">Reason:</span> {p.reason}</p>}
      {rejecting && p.status === "pending" ? <RejectForm payment={p} onClose={() => setRejecting(false)} /> : (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
          {p.phone && <Button asChild size="sm" variant="outline"><a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}><Phone /> {p.phone}</a></Button>}
          {p.whatsapp && <Button asChild size="sm" variant="outline"><a href={p.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a></Button>}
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
