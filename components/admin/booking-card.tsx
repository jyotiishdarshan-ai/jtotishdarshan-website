"use client";

import { Check, CheckCheck, EllipsisVertical, IndianRupee, Mail, Phone, RotateCcw, Trash2, X } from "lucide-react";
import { useState } from "react";
import { deleteLead, setBookingPaid, setLeadStatus } from "@/actions/admin/people";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { BookingDoc } from "@/models";
import { Confirm } from "./confirm";
import { CopyButton } from "./copy-button";
import { Detail } from "./payment-card";
import { useRun } from "./use-run";

type Status = BookingDoc["status"];
export type BookingRow = {
  id: string; name: string; phone: string; email: string; whatsapp: string; service: string; mode: string; time: string; message: string; amount: string; paid: boolean; status: Status; sent: string;
  /** The day the client asked for, and how far away it is while the booking is open. */
  date: string; dateNote: string;
  birth: { date: string; time: string; place: string };
};

const BADGE: Record<Status, { label: string; variant: "default" | "secondary" | "outline" }> = {
  new: { label: "New", variant: "default" },
  confirmed: { label: "Confirmed", variant: "secondary" },
  completed: { label: "Completed", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "outline" },
};

const missing = <span className="text-muted-foreground">Not given</span>;

export function BookingCard({ booking: b }: { booking: BookingRow }) {
  const { busy, run } = useRun();
  const [deleting, setDeleting] = useState(false);
  const mark = (status: Status) => run(() => setLeadStatus("booking", b.id, status));
  const open = b.status === "new" || b.status === "confirmed";
  const birth = [["Date of birth", b.birth.date], ["Time of birth", b.birth.time], ["Place of birth", b.birth.place]].filter(([, v]) => v);
  return (
    <article className="overflow-hidden rounded-xl border bg-card" aria-busy={busy}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-sans text-lg font-semibold">{b.name}<Badge variant={BADGE[b.status].variant}>{BADGE[b.status].label}</Badge></h2>
          <p className="text-muted-foreground">{b.service || "Consultation"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:flex-col sm:items-end">
          {b.amount && <p className="font-sans text-2xl font-semibold tabular-nums">{b.amount}</p>}
          <p className="text-sm text-muted-foreground">{b.paid ? "Paid" : b.amount ? "Not paid" : "No fee set"}</p>
        </div>
      </div>
      <dl className="grid gap-x-6 gap-y-4 border-t p-4 sm:grid-cols-2 sm:p-5">
        <Detail label="Preferred time">
          <span className="block">{b.date || "No date given"}{b.dateNote && ` (${b.dateNote})`}</span>
          <span className="block">{b.time || "Any time"}</span>
        </Detail>
        <Detail label="Meeting">{b.mode || missing}</Detail>
        <Detail label="Birth details">
          {birth.length ? (
            <span className="flex items-start gap-2">
              <span className="min-w-0">
                <span className="block">{[b.birth.date, b.birth.time].filter(Boolean).join(", ")}</span>
                <span className="block">{b.birth.place}</span>
                {birth.length < 3 && <span className="block text-sm text-muted-foreground">Missing: {[!b.birth.date && "date", !b.birth.time && "time", !b.birth.place && "place"].filter(Boolean).join(", ")}</span>}
              </span>
              <CopyButton text={[`Name: ${b.name}`, ...birth.map(([k, v]) => `${k}: ${v}`)].join("\n")} label={`Copy the birth details of ${b.name}`} done="Birth details copied" />
            </span>
          ) : missing}
        </Detail>
        <Detail label="Contact">
          <span className="flex items-start gap-2">
            <span className="min-w-0"><span className="block">{b.phone || missing}</span>{b.email && <span className="block break-all">{b.email}</span>}</span>
            {b.phone && <CopyButton text={b.phone} label={`Copy the phone number of ${b.name}`} done="Phone number copied" />}
          </span>
        </Detail>
        {b.message && <Detail label="What the client wants to ask" className="sm:col-span-2"><span className="block max-w-prose whitespace-pre-line">{b.message}</span></Detail>}
        <p className="text-sm text-muted-foreground sm:col-span-2">Request received {b.sent}</p>
      </dl>
      <div className="flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-3 sm:px-5">
        {b.phone && <Button asChild size="sm" variant="outline"><a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}><Phone /> Call</a></Button>}
        {b.whatsapp && <Button asChild size="sm" variant="outline"><a href={b.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a></Button>}
        {b.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${b.email}`}><Mail /> Email</a></Button>}
        <div className="flex items-center gap-2 max-sm:w-full sm:ml-auto">
          {b.status === "new" && <Button type="button" size="sm" disabled={busy} onClick={() => mark("confirmed")} className="max-sm:flex-1"><Check /> Confirm booking</Button>}
          {b.status === "confirmed" && <Button type="button" size="sm" disabled={busy} onClick={() => mark("completed")} className="max-sm:flex-1"><CheckCheck /> Mark completed</Button>}
          {!open && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => mark("confirmed")} className="max-sm:flex-1"><RotateCcw /> Reopen</Button>}
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" disabled={busy} aria-label={`More actions for ${b.name}`}><EllipsisVertical /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => run(() => setBookingPaid(b.id, !b.paid))}><IndianRupee /> {b.paid ? "Mark as not paid" : "Mark as paid"}</DropdownMenuItem>
              {b.status !== "new" && <DropdownMenuItem onSelect={() => mark("new")}><RotateCcw /> Move back to new</DropdownMenuItem>}
              {b.status === "new" && <DropdownMenuItem onSelect={() => mark("completed")}><CheckCheck /> Mark completed</DropdownMenuItem>}
              {b.status !== "cancelled" && <DropdownMenuItem onSelect={() => mark("cancelled")}><X /> Cancel booking</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}><Trash2 /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <Confirm open={deleting} onOpenChange={setDeleting} title="Delete this booking?" text={`The booking from ${b.name} will be deleted. This cannot be undone.`} action="Delete" onConfirm={() => run(() => deleteLead("booking", b.id))} />
    </article>
  );
}
