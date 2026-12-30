import type { Metadata } from "next";
import { Download } from "lucide-react";
import Link from "next/link";
import { BookingCard, type BookingRow } from "@/components/admin/booking-card";
import { whatsappTo } from "@/components/admin/lead-page";
import { LinkTabs } from "@/components/admin/link-tabs";
import { PageTitle } from "@/components/admin/page-title";
import { Pager } from "@/components/admin/pager";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BOOKING_VIEWS, bookingFilter, bookingView, todayInIndia, type BookingView } from "@/lib/booking-view";
import { connectDB } from "@/lib/db";
import { formatDate, formatPrice, plural } from "@/lib/format";
import { PAGE_SIZE, pageNumber, searchRegex } from "@/lib/paging";
import { requireAdminPage } from "@/lib/session";
import { Booking, type BookingDoc } from "@/models";

export const metadata: Metadata = { title: "Bookings" };

const path = "/jyotish-admin/bookings";
const viewHref = (view: BookingView) => (view === "all" ? path : `${path}?status=${view}`);
const LABELS: Record<BookingView, string> = { all: "All", new: "New", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", upcoming: "Upcoming", due: "Payment due" };
const EMPTY: Record<BookingView, string> = {
  all: "Consultation requests from the website will appear here.", new: "Every request has been answered. New ones will appear here.",
  confirmed: "Bookings you confirm are listed here.", completed: "Consultations you mark as completed are listed here.", cancelled: "Cancelled bookings are listed here.",
  upcoming: "Confirmed bookings with a date from today on are listed here.", due: "No confirmed or completed booking is waiting for payment.",
};

/** Only well-formed values are formatted. Anything else is shown as it was typed. */
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const showDay = (v: string) => (isDay(v) ? formatDate(`${v}T00:00:00Z`) : v);
function showTime(v: string) {
  const [, h, m] = v.match(/^(\d{2}):(\d{2})/) ?? [];
  return h ? `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? "am" : "pm"}` : v;
}

/** How far away the asked day is, while the booking is still open. */
function dayNote(value: string, status: BookingDoc["status"], today: string) {
  if (!isDay(value) || status === "completed" || status === "cancelled") return "";
  const days = Math.round((Date.parse(value) - Date.parse(today)) / 86_400_000);
  return days < 0 ? "date has passed" : days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${plural(days, "day")}`;
}

const toRow = (b: BookingDoc, today: string): BookingRow => ({
  id: String(b._id), name: b.name, phone: b.phone, email: b.email, whatsapp: whatsappTo(b.phone, b.name), service: b.serviceTitle, mode: b.mode, time: b.preferredTime, message: b.message,
  amount: b.amount ? formatPrice(b.amount, b.currency) : "", paid: b.paymentStatus === "paid", status: b.status, sent: formatDate(b.createdAt.toISOString(), true),
  date: showDay(b.preferredDate), dateNote: dayNote(b.preferredDate, b.status, today),
  birth: { date: showDay(b.birthDate), time: showTime(b.birthTime), place: b.birthPlace },
});

export default async function BookingsPage({ searchParams }: PageProps<"/jyotish-admin/bookings">) {
  await requireAdminPage();
  const query = await searchParams;
  await connectDB();
  const view = bookingView(query.status);
  const page = pageNumber(query.page);
  const word = searchRegex(query.q);
  const q = word ? String(query.q).trim() : "";
  const filter = { ...bookingFilter(view), ...(word && { $or: ["name", "phone", "email", "serviceTitle"].map((f) => ({ [f]: word })) }) };
  const count = async (v: BookingView) => [v, await Booking.countDocuments(bookingFilter(v))] as const;
  const [rows, total, counted] = await Promise.all([
    // The next consultation comes first in the upcoming list, the latest request everywhere else
    Booking.find(filter).sort(view === "upcoming" ? { preferredDate: 1, createdAt: 1 } : { createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean<BookingDoc[]>(),
    Booking.countDocuments(filter),
    Promise.all(BOOKING_VIEWS.map(count)),
  ]);
  const counts = Object.fromEntries(counted) as Record<BookingView, number>;
  const today = todayInIndia();
  return (
    <>
      <PageTitle title="Bookings" intro="Agree on a time with the client, then confirm the booking here.">
        <Button asChild variant="outline"><a href={`/api/admin/export/bookings?status=${view}`} download><Download /> Export CSV</a></Button>
      </PageTitle>
      <LinkTabs label="Filter bookings" current={view} tabs={BOOKING_VIEWS.map((s) => ({ key: s, label: `${LABELS[s]} (${counts[s]})`, href: viewHref(s) }))} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <form action={path} className="flex w-full max-w-md gap-2">
          {view !== "all" && <input type="hidden" name="status" value={view} />}
          <Input type="search" name="q" key={q} defaultValue={q} aria-label="Search bookings" placeholder="Name, phone, email or service" />
          <Button type="submit" variant="outline">Search</Button>
        </form>
        {q && (
          <p className="text-sm text-muted-foreground">
            {plural(total, "booking")} for “{q}”. <Link href={viewHref(view)} className="font-medium text-foreground underline underline-offset-4">Clear search</Link>
          </p>
        )}
      </div>
      {rows.length ? (
        <div className="grid gap-4">{rows.map((b) => <BookingCard key={String(b._id)} booking={toRow(b, today)} />)}</div>
      ) : (
        <EmptyState title={q ? "Nothing matches" : "No bookings here"} text={q ? "Try another name, phone number or service." : EMPTY[view]} />
      )}
      <Pager path={path} page={page} total={total} query={{ ...(view !== "all" && { status: view }), ...(q && { q }) }} />
    </>
  );
}
