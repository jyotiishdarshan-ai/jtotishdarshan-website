"use client";

import { Mail, Phone, Trash2 } from "lucide-react";
import { deleteLead, setBookingPaid, setLeadStatus } from "@/actions/admin/people";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Confirm } from "./confirm";
import { useRun } from "./use-run";

export type Lead = {
  kind: "enquiry" | "booking";
  id: string;
  title: string;
  name: string;
  phone: string;
  email: string;
  when: string;
  status: string;
  message: string;
  details: [label: string, value: string][];
  /** WhatsApp link to the person, when the phone number allows it. */
  whatsapp: string;
  paid?: boolean;
};

export function LeadCard({ lead, statuses }: { lead: Lead; statuses: readonly { value: string; label: string }[] }) {
  const { busy, run } = useRun();
  return (
    <article className="rounded-xl border bg-card p-4 sm:p-5" aria-busy={busy}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 font-sans text-lg font-semibold">{lead.name}{lead.status === "new" && <Badge>New</Badge>}</h2>
          <p className="text-muted-foreground">{lead.title}</p>
          <p className="text-sm text-muted-foreground">{lead.when}</p>
        </div>
        <Select value={lead.status} disabled={busy} onValueChange={(v) => run(() => setLeadStatus(lead.kind, lead.id, v))}>
          <SelectTrigger aria-label={`Status of ${lead.name}`} className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{statuses.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {lead.message && <p className="mt-4 max-w-prose whitespace-pre-line break-words">{lead.message}</p>}
      {lead.details.length > 0 && (
        <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {lead.details.map(([k, v]) => <div key={k} className="flex gap-2"><dt className="shrink-0 text-muted-foreground">{k}:</dt><dd className="min-w-0 break-words">{v}</dd></div>)}
        </dl>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
        {lead.phone && <Button asChild size="sm" variant="outline"><a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}><Phone /> {lead.phone}</a></Button>}
        {lead.whatsapp && <Button asChild size="sm" variant="outline"><a href={lead.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a></Button>}
        {lead.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${lead.email}`}><Mail /> Email</a></Button>}
        <div className="ml-auto flex items-center gap-2">
          {lead.paid !== undefined && <label className="flex min-h-11 items-center gap-2 text-sm">Paid<Switch checked={lead.paid} disabled={busy} aria-label={`Paid: ${lead.name}`} onCheckedChange={(v) => run(() => setBookingPaid(lead.id, v))} /></label>}
          <Confirm title={`Delete this ${lead.kind}?`} text={`The record from ${lead.name} will be deleted. This cannot be undone.`} action="Delete" onConfirm={() => run(() => deleteLead(lead.kind, lead.id))}>
            <Button type="button" variant="ghost" size="icon" aria-label={`Delete the ${lead.kind} from ${lead.name}`}><Trash2 /></Button>
          </Confirm>
        </div>
      </div>
    </article>
  );
}
