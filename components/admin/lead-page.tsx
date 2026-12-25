import { Download } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { connectDB } from "@/lib/db";
import { formatDate, formatPrice, whatsappLink } from "@/lib/format";
import { PAGE_SIZE, pageNumber, searchRegex } from "@/lib/paging";
import { requireAdminPage } from "@/lib/session";
import { Booking, BOOKING_STATUS, Enquiry, ENQUIRY_STATUS } from "@/models";
import { LeadCard, type Lead } from "./lead-card";
import { LinkTabs } from "./link-tabs";
import { PageTitle } from "./page-title";
import { Pager } from "./pager";

type Query = Record<string, string | string[] | undefined>;

/** Ten digits is an Indian number without its country code. */
export function whatsappTo(phone: string, name: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return whatsappLink(digits.length === 10 ? `91${digits}` : digits, `Namaste ${name},`) ?? "";
}
const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pairs = (list: [string, string | null | undefined][]) => list.filter((p): p is [string, string] => Boolean(p[1]));
const day = (v: string) => (v ? formatDate(`${v}T00:00:00Z`) : "");

const ENQUIRY_FROM = { contact: "Contact page", course: "Course enquiry", service: "Service enquiry" };

async function loadEnquiries(filter: object, skip: number): Promise<Lead[]> {
  const rows = await Enquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(PAGE_SIZE).lean();
  return rows.map((e) => ({
    kind: "enquiry", id: String(e._id), name: e.name, phone: e.phone, email: e.email, when: formatDate(e.createdAt.toISOString(), true), status: e.status, message: e.message,
    title: e.subject || ENQUIRY_FROM[e.source], details: pairs([["From", ENQUIRY_FROM[e.source]], ["About", e.reference]]), whatsapp: whatsappTo(e.phone, e.name),
  }));
}
async function loadBookings(filter: object, skip: number): Promise<Lead[]> {
  const rows = await Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(PAGE_SIZE).lean();
  return rows.map((b) => ({
    kind: "booking", id: String(b._id), name: b.name, phone: b.phone, email: b.email, when: `Sent ${formatDate(b.createdAt.toISOString(), true)}`, status: b.status, message: b.message,
    title: b.serviceTitle, paid: b.paymentStatus === "paid", whatsapp: whatsappTo(b.phone, b.name),
    details: pairs([
      ["Wants", [day(b.preferredDate), b.preferredTime].filter(Boolean).join(", ")], ["By", b.mode], ["Born", [day(b.birthDate), b.birthTime].filter(Boolean).join(", ")],
      ["Birth place", b.birthPlace], ["Price", b.amount ? formatPrice(b.amount, b.currency) : ""],
    ]),
  }));
}

const KINDS = {
  enquiries: { title: "Enquiries", intro: "Messages from the contact, course and service forms.", statuses: ENQUIRY_STATUS, fields: ["name", "phone", "email", "subject", "message"], load: loadEnquiries, count: (f: object) => Enquiry.countDocuments(f) },
  bookings: { title: "Bookings", intro: "Consultation requests. Confirm a time with the client, then mark it here.", statuses: BOOKING_STATUS, fields: ["name", "phone", "email", "serviceTitle"], load: loadBookings, count: (f: object) => Booking.countDocuments(f) },
};

export async function LeadPage({ type, query }: { type: keyof typeof KINDS; query: Query }) {
  await requireAdminPage();
  await connectDB();
  const kind = KINDS[type];
  const path = `/jyotish-admin/${type}`;
  const statuses = (kind.statuses as readonly string[]).map((value) => ({ value, label: statusLabel(value) }));
  const status = statuses.find((s) => s.value === query.status)?.value ?? "all";
  const page = pageNumber(query.page);
  const word = searchRegex(query.q);
  const q = word ? String(query.q).trim() : "";
  const filter = { ...(status !== "all" && { status }), ...(word && { $or: kind.fields.map((f) => ({ [f]: word })) }) };
  const [leads, total, ...counts] = await Promise.all([kind.load(filter, (page - 1) * PAGE_SIZE), kind.count(filter), ...statuses.map((s) => kind.count({ status: s.value }))]);
  const tabs = [{ key: "all", label: "All", href: path }, ...statuses.map((s, i) => ({ key: s.value, label: `${s.label} (${counts[i]})`, href: `${path}?status=${s.value}` }))];
  const filtered = Boolean(q) || status !== "all";
  return (
    <>
      <PageTitle title={kind.title} intro={kind.intro}>
        <Button asChild variant="outline"><a href={`/api/admin/export/${type}?status=${status}`} download><Download /> Export CSV</a></Button>
      </PageTitle>
      <LinkTabs label="Filter by status" tabs={tabs} current={status} />
      <form action={path} className="mb-5 flex max-w-md gap-2">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <Input type="search" name="q" key={q} defaultValue={q} aria-label={`Search ${type}`} placeholder="Name, phone or email" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {leads.length ? (
        <div className="grid gap-4">{leads.map((l) => <LeadCard key={l.id} lead={l} statuses={statuses} />)}</div>
      ) : (
        <EmptyState title={filtered ? "Nothing matches" : "Nothing here yet"} text={filtered ? "Try another filter or search word." : "New requests from the website will appear here."} />
      )}
      <Pager path={path} page={page} total={total} query={{ ...(status !== "all" && { status }), ...(q && { q }) }} />
    </>
  );
}
