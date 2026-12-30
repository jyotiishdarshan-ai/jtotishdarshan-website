"use client";

import { Check, CreditCard, Mail, Phone, Truck, Undo2, X } from "lucide-react";
import { useState } from "react";
import { approveBookOrder, markBookSent, rejectBookOrder, undoBookSent } from "@/actions/admin/orders";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Button } from "@/components/ui/button";
import type { BookOrderDoc } from "@/models";
import { CopyButton } from "./copy-button";
import { Detail, RejectForm, Screenshot } from "./payment-card";
import { useRun } from "./use-run";

export type BookOrderRow = {
  id: string; number: string; book: string; copies: string; name: string; phone: string; email: string; whatsapp: string; address: string; note: string; amount: string;
  method: BookOrderDoc["method"]; utr: string; paymentId: string; screenshot: { full: string; preview: string } | null;
  status: BookOrderDoc["status"]; reason: string; when: string; sent: string;
};

export function BookOrderCard({ order: o }: { order: BookOrderRow }) {
  const { busy, run } = useRun();
  const [rejecting, setRejecting] = useState(false);
  const reference = o.utr || o.paymentId;
  return (
    <article className="overflow-hidden rounded-xl border bg-card" aria-busy={busy}>
      <div className="flex gap-4 p-4 sm:gap-6 sm:p-5">
        {o.method === "upi" ? <Screenshot payment={o} /> : (
          <div className="grid h-28 w-22 shrink-0 place-content-center justify-items-center gap-1.5 rounded-lg border bg-muted p-2 text-center text-xs text-muted-foreground sm:h-44 sm:w-35"><CreditCard className="size-5" aria-hidden="true" />{o.status === "unpaid" ? "Razorpay, not paid" : "Paid with Razorpay"}</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <div className="min-w-0">
              <h2 className="font-sans text-lg font-semibold">{o.book}</h2>
              <p className="text-muted-foreground">{o.copies} · Order {o.number}</p>
            </div>
            <p className="font-sans text-2xl font-semibold tabular-nums">{o.amount}</p>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Ordered {o.when}{o.sent && `, sent ${o.sent}`}</p>
        </div>
      </div>
      <dl className="grid gap-x-6 gap-y-4 border-t p-4 sm:grid-cols-2 sm:p-5">
        <Detail label="Send to">
          <span className="flex items-start justify-between gap-2">
            <span className="min-w-0 whitespace-pre-line"><span className="font-medium">{o.name}</span>{`\n${o.address}`}</span>
            <CopyButton text={`${o.name}\n${o.address}\nPhone: ${o.phone}`} label="Copy the address" done="Address copied" />
          </span>
        </Detail>
        <div className="grid content-start gap-4">
          <Detail label="Phone">{o.phone}</Detail>
          {o.email && <Detail label="Email"><span className="break-all">{o.email}</span></Detail>}
          {(reference || o.status !== "unpaid") && (
            <Detail label={o.method === "upi" ? "UTR or transaction ID" : "Razorpay payment ID"}>
              {reference ? <span className="flex items-center gap-1"><span className="min-w-0 font-semibold break-all select-all">{reference}</span><CopyButton text={reference} label="Copy the number" done="Number copied" /></span> : <span className="text-muted-foreground">Not given</span>}
            </Detail>
          )}
        </div>
        {o.note && <Detail label="Note from the buyer" className="sm:col-span-2">{o.note}</Detail>}
        {o.status === "rejected" && o.reason && <Detail label="Why it was rejected" className="sm:col-span-2">{o.reason}</Detail>}
      </dl>
      {rejecting && o.status === "pending" ? (
        <RejectForm utr={o.utr} label={o.email ? "Why? The buyer gets this by email" : "Why? This buyer gave no email, so tell them yourself"} reject={(data) => rejectBookOrder(o.id, data)} onClose={() => setRejecting(false)} />
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-3 sm:px-5">
          <Button asChild size="sm" variant="outline"><a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`}><Phone /> Call</a></Button>
          {o.whatsapp && <Button asChild size="sm" variant="outline"><a href={o.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a></Button>}
          {o.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${o.email}`}><Mail /> Email</a></Button>}
          <div className="flex gap-2 max-sm:w-full sm:ml-auto">
            {o.status === "pending" && (
              <>
                <Button type="button" variant="outline" disabled={busy} onClick={() => setRejecting(true)} className="max-sm:flex-1"><X /> Reject</Button>
                <Button type="button" disabled={busy} onClick={() => run(() => approveBookOrder(o.id))} className="max-sm:flex-1"><Check /> Payment received</Button>
              </>
            )}
            {o.status === "paid" && <Button type="button" disabled={busy} onClick={() => run(() => markBookSent(o.id))} className="max-sm:flex-1"><Truck /> Mark as sent</Button>}
            {o.status === "sent" && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => run(() => undoBookSent(o.id))}><Undo2 /> Not sent yet</Button>}
          </div>
        </div>
      )}
    </article>
  );
}
